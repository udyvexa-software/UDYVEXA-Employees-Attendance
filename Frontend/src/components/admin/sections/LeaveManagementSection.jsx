import React, { useState, useEffect, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  BarChart3,
  CalendarDays,
  CalendarRange,
  ChevronRight,
  Send,
} from "lucide-react";
import axios from "../../../axiosConfig";
import { supabase } from "../../../supabaseClient";
import ToastProvider from "../attendance/Toast";
import { toDateKeyIST } from "../attendance/AttendanceCalendar";
import RequestLeaveView from "../leave-management/RequestLeaveView";
import EmployeeLeaveReportView from "../leave-management/EmployeeLeaveReportView";
import EmployeeHolidayView from "../leave-management/EmployeeHolidayView";
import SupremeLeavesReportSection from "../attendance/SupremeLeavesReportSection";
import SupremeHolidayReportSection from "../attendance/SupremeHolidayReportSection";

const countInclusiveLeaveDays = (leave) => {
  const s = String(leave?.startDate || "").slice(0, 10);
  const e = String(leave?.endDate || leave?.startDate || "").slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return 1;
  const startMs = Date.parse(`${s}T00:00:00Z`);
  const endMs = /^\d{4}-\d{2}-\d{2}$/.test(e)
    ? Date.parse(`${e}T00:00:00Z`)
    : startMs;
  const diff = Math.round((endMs - startMs) / (1000 * 60 * 60 * 24)) + 1;
  return diff > 0 ? diff : 1;
};

const ANNUAL_LEAVE_LIMIT = 30;

function LeaveManagementContent({ role = "Admin", admin }) {
  const isSupreme = role === "Supreme";
  const userId = admin?.id || admin?._id;
  const [activeSubTab, setActiveSubTab] = useState(
    isSupreme ? "report" : "request"
  );
  const [myLeaves, setMyLeaves] = useState([]);
  const [allLeaves, setAllLeaves] = useState([]);
  const [holidays, setHolidays] = useState([]);

  const fetchEmployeeData = useCallback(async () => {
    try {
      const holidaysPromise = axios.get("/holidays/desc");
      if (isSupreme) {
        const holidaysRes = await holidaysPromise;
        setHolidays(Array.isArray(holidaysRes.data) ? holidaysRes.data : []);
        return;
      }

      const [leavesRes, holidaysRes] = await Promise.all([
        axios.get("/leaves"),
        holidaysPromise,
      ]);
      setMyLeaves(Array.isArray(leavesRes.data) ? leavesRes.data : []);
      setHolidays(Array.isArray(holidaysRes.data) ? holidaysRes.data : []);
    } catch (error) {
      console.error("Failed to fetch leave management data:", error);
    }
  }, [isSupreme]);

  const fetchSupremeLeaves = useCallback(async () => {
    try {
      const res = await axios.get("/leaves/all");
      setAllLeaves(Array.isArray(res.data) ? res.data : []);
    } catch (error) {
      console.error("Failed to fetch all team leaves:", error);
    }
  }, []);

  useEffect(() => {
    fetchEmployeeData();
    if (isSupreme) {
      fetchSupremeLeaves();
    }

    const syncAll = () => {
      fetchEmployeeData();
      if (isSupreme) fetchSupremeLeaves();
    };

    const intervalId = setInterval(syncAll, 15000);

    const handleLeaveUpdated = () => syncAll();
    const handleHolidayUpdated = () => fetchEmployeeData();

    window.addEventListener("leaveStatusUpdated", handleLeaveUpdated);
    window.addEventListener("holidayUpdated", handleHolidayUpdated);

    const channels = [];

    if (isSupreme) {
      const supremeBroadcastChannel = supabase
        .channel("leave-realtime-supreme", {
          config: { broadcast: { self: true } },
        })
        .on("broadcast", { event: "LEAVE_EVENT" }, syncAll)
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "leaves" },
          syncAll
        )
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "holidays" },
          () => fetchEmployeeData()
        )
        .subscribe();
      channels.push(supremeBroadcastChannel);
    } else if (userId) {
      const cleanId = String(userId).trim();
      const userLeaveChannel = supabase
        .channel(`leave-realtime:${cleanId}`, {
          config: { broadcast: { self: true } },
        })
        .on("broadcast", { event: "LEAVE_EVENT" }, syncAll)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "leaves",
            filter: `user_id=eq.${cleanId}`,
          },
          syncAll
        )
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "holidays" },
          () => fetchEmployeeData()
        )
        .subscribe();
      channels.push(userLeaveChannel);
    }

    return () => {
      clearInterval(intervalId);
      window.removeEventListener("leaveStatusUpdated", handleLeaveUpdated);
      window.removeEventListener("holidayUpdated", handleHolidayUpdated);
      for (const ch of channels) {
        supabase.removeChannel(ch);
      }
    };
  }, [isSupreme, userId, fetchEmployeeData, fetchSupremeLeaves]);

  const quota = useMemo(() => {
    const currentYear = toDateKeyIST(new Date().toISOString()).slice(0, 4);
    const currentYearApproved = myLeaves.filter(
      (l) =>
        l.status === "approved" &&
        toDateKeyIST(l.startDate).slice(0, 4) === currentYear
    );
    const approvedEmergencyDays = currentYearApproved
      .filter((l) => String(l.leaveType || "").toLowerCase() === "emergency")
      .reduce((sum, l) => sum + countInclusiveLeaveDays(l), 0);
    const approvedScheduledDays = currentYearApproved
      .filter((l) => String(l.leaveType || "").toLowerCase() === "scheduled")
      .reduce((sum, l) => sum + countInclusiveLeaveDays(l), 0);
    const totalTaken = approvedEmergencyDays + approvedScheduledDays;
    return {
      totalLimit: ANNUAL_LEAVE_LIMIT,
      totalTaken,
      totalRemaining: Math.max(0, ANNUAL_LEAVE_LIMIT - totalTaken),
      scheduledTaken: approvedScheduledDays,
      emergencyTaken: approvedEmergencyDays,
      usagePercent: Math.min(
        100,
        Math.round((totalTaken / ANNUAL_LEAVE_LIMIT) * 100)
      ),
    };
  }, [myLeaves]);

  const pendingTeamCount = useMemo(
    () => allLeaves.filter((l) => l.status === "pending").length,
    [allLeaves]
  );
  const upcomingHolidaysCount = useMemo(() => {
    const todayStr = toDateKeyIST(new Date().toISOString());
    return holidays.filter((h) => toDateKeyIST(h.date) >= todayStr).length;
  }, [holidays]);

  const pillars = isSupreme
    ? [
        {
          id: "report",
          title: "Leave Report",
          subtitle: "Review & approve team requests",
          icon: BarChart3,
          badge: pendingTeamCount > 0 ? `${pendingTeamCount} pending` : `${allLeaves.length} total`,
          accentRing: "border-emerald-500 bg-emerald-50/70",
          iconWrap: "bg-emerald-600 text-white",
          badgeClass:
            pendingTeamCount > 0
              ? "bg-rose-500 text-white"
              : "bg-emerald-100 text-emerald-700",
        },
        {
          id: "holidays",
          title: "Holidays",
          subtitle: "Manage company holidays",
          icon: CalendarDays,
          accentRing: "border-indigo-500 bg-indigo-50/70",
          iconWrap: "bg-indigo-600 text-white",
        },
      ]
    : [
        {
          id: "request",
          title: "Request Leave",
          subtitle: "Apply for leave",
          icon: Send,
          accentRing: "border-[#018ffc] bg-sky-50/80",
          iconWrap: "bg-[#018ffc] text-white",
        },
        {
          id: "report",
          title: "Leave Report",
          subtitle: "View your leaves",
          icon: BarChart3,
          accentRing: "border-emerald-500 bg-emerald-50/70",
          iconWrap: "bg-emerald-600 text-white",
        },
        {
          id: "holidays",
          title: "Holidays",
          subtitle: "Check holidays",
          icon: CalendarDays,
          accentRing: "border-indigo-500 bg-indigo-50/70",
          iconWrap: "bg-indigo-600 text-white",
        },
      ];

  const effectiveSubTab =
    isSupreme && activeSubTab === "request" ? "report" : activeSubTab;

  return (
    <div className="w-full max-w-7xl mx-auto space-y-6">
      {/* Executive Header Banner */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-5 sm:p-6 relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-72 bg-gradient-to-l from-sky-50 via-indigo-50/30 to-transparent pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="flex items-center gap-4">
            <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-[#092344] via-[#102B50] to-[#018ffc] text-white flex items-center justify-center shadow-lg shadow-blue-900/15 shrink-0">
              <CalendarRange className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-xl sm:text-2xl font-black text-[#102B50] tracking-tight">
                  Leave Management
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                {isSupreme
                  ? "Approve workforce leave requests and manage official company holidays"
                  : "Submit time-off applications, monitor leave balances, and explore company holidays"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {!isSupreme ? (
              <div className="px-3.5 py-2 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs">
                <span className="text-slate-500">Leave Utilization: </span>
                <span className="font-extrabold text-[#102B50] tabular-nums">
                  {quota.totalTaken} / {quota.totalLimit} days
                </span>
              </div>
            ) : (
              <>
                <div className="px-3.5 py-2 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs">
                  <span className="text-slate-500">Upcoming Holidays: </span>
                  <span className="font-extrabold text-[#102B50] tabular-nums">
                    {upcomingHolidaysCount}
                  </span>
                </div>
                {pendingTeamCount > 0 && (
                  <div className="px-3.5 py-2 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700">
                    {pendingTeamCount} Team Approval{pendingTeamCount > 1 ? "s" : ""} Pending
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* Interactive Pillar Cards */}
        <div
          className={`relative z-10 grid grid-cols-1 ${
            isSupreme ? "md:grid-cols-2" : "md:grid-cols-3"
          } gap-3 mt-5 pt-5 border-t border-slate-100`}
        >
          {pillars.map((pillar) => {
            const Icon = pillar.icon;
            const isActive = effectiveSubTab === pillar.id;
            return (
              <button
                key={pillar.id}
                type="button"
                onClick={() => setActiveSubTab(pillar.id)}
                className={`text-left rounded-2xl border-2 p-3.5 sm:p-4 flex items-center justify-between gap-3 transition-all cursor-pointer ${
                  isActive
                    ? `${pillar.accentRing} shadow-xs`
                    : "border-slate-200/70 bg-slate-50/40 hover:bg-white hover:border-slate-300"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                      isActive
                        ? pillar.iconWrap
                        : "bg-white border border-slate-200 text-slate-600"
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-bold text-[#102B50]">
                        {pillar.title}
                      </p>
                      {pillar.badge && (
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${pillar.badgeClass}`}
                        >
                          {pillar.badge}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5 truncate">
                      {pillar.subtitle}
                    </p>
                  </div>
                </div>
                <ChevronRight
                  className={`w-4 h-4 shrink-0 transition-transform ${
                    isActive ? "text-[#102B50] translate-x-0.5" : "text-slate-400"
                  }`}
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Pillar Workspace */}
      <AnimatePresence mode="wait">
        <motion.div
          key={effectiveSubTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.2 }}
        >
          {!isSupreme && effectiveSubTab === "request" && (
            <RequestLeaveView
              leaves={myLeaves}
              holidays={holidays}
              quota={quota}
              onLeaveSubmitted={() => {
                fetchEmployeeData();
              }}
              onNavigateTab={setActiveSubTab}
            />
          )}

          {effectiveSubTab === "report" &&
            (isSupreme ? (
              <SupremeLeavesReportSection
                leaves={allLeaves}
                fetchAllLeaves={fetchSupremeLeaves}
              />
            ) : (
              <EmployeeLeaveReportView
                leaves={myLeaves}
                quota={quota}
                onRefresh={fetchEmployeeData}
                onNavigateTab={setActiveSubTab}
              />
            ))}

          {effectiveSubTab === "holidays" &&
            (isSupreme ? (
              <SupremeHolidayReportSection />
            ) : (
              <EmployeeHolidayView holidays={holidays} />
            ))}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

export default function LeaveManagementSection(props) {
  return (
    <ToastProvider>
      <LeaveManagementContent {...props} />
    </ToastProvider>
  );
}

import React, { useCallback, useMemo, useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import confetti from "canvas-confetti";
import {
  Play,
  Square,
  LogIn,
  LogOut,
  Calendar,
  CalendarDays,
  CalendarClock,
  Send,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Zap,
  Flag,
  ArrowRight,
  Loader2,
  X,
  Building2,
  Home,
} from "lucide-react";
import ClockIST from "./ClockIST";
import AttendanceCalendar, {
  buildAttendanceMaps,
  determineStatus,
  toDateKeyIST,
} from "./AttendanceCalendar";
import { calculateSummary } from "./calculateSummary";
import ReasonModal from "./ReasonModal";
import { safeDate } from "./normalizeTimestamp";
import CreateDailyUpdateModal from "../tasks/CreateDailyUpdateModal";
import { useToast } from "./Toast";
import axios from "../../../axiosConfig";

const getCooldownDuration = () => {
  // Random duration between 5 and 10 minutes (300,000ms to 600,000ms)
  return Math.floor(Math.random() * (600000 - 300000 + 1)) + 300000;
};

const getGreetingIST = () => {
  const hourStr = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    hour12: false,
  }).format(new Date());
  const parsedHour = parseInt(hourStr, 10);
  const hour = parsedHour === 24 ? 0 : parsedHour;
  if (hour < 12) return "Good morning,";
  if (hour < 17) return "Good afternoon,";
  return "Good evening,";
};

const getInitials = (name = "") => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "EM";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
};

const formatTimeShortIST = (ts) => {
  const d = safeDate(ts);
  if (!d) return "--:--";
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  })
    .format(d)
    .toUpperCase();
};

const formatDateShortIST = (dateOrKey) => {
  if (!dateOrKey) return "";
  const d =
    typeof dateOrKey === "string" && /^\d{4}-\d{2}-\d{2}$/.test(dateOrKey)
      ? new Date(`${dateOrKey}T06:00:00Z`)
      : safeDate(dateOrKey);
  if (!d) return "";
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    weekday: "short",
    month: "short",
    day: "2-digit",
    year: "numeric",
  }).format(d);
};

const formatTotalHours = (hoursFloat) => {
  if (!hoursFloat || hoursFloat <= 0) return "00h 00m";
  const totalMinutes = Math.round(hoursFloat * 60);
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, "0")}h ${String(m).padStart(2, "0")}m`;
};

export default function NormalView({
  today = {},
  recent = [],
  onMark,
  onRefresh,
  admin,
  loading: parentLoading = false,
}) {
  const safeToday = useMemo(() => today || {}, [today]);

  const [todayKey, setTodayKey] = useState(() =>
    toDateKeyIST(new Date().toISOString())
  );
  const todayRecordDateKey = safeToday?.date
    ? toDateKeyIST(safeToday.date)
    : todayKey;
  const isTodayRecord = todayRecordDateKey === todayKey;
  const todayLogs = useMemo(
    () => (isTodayRecord ? safeToday?.logs || [] : []),
    [isTodayRecord, safeToday]
  );

  const [pending, setPending] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [actionError, setActionError] = useState("");
  const [isCreateUpdateModalOpen, setCreateUpdateModalOpen] = useState(false);
  const [showAllActivityModal, setShowAllActivityModal] = useState(false);
  const [holidays, setHolidays] = useState([]);
  const [userLeaves, setUserLeaves] = useState([]);
  const [cooldownActive, setCooldownActive] = useState(false);
  const [cooldownTimer, setCooldownTimer] = useState(0); // in seconds
  const isHybrid = Boolean(admin?.hybridEnabled);
  const [selectedWorkMode, setSelectedWorkMode] = useState(null);
  const [workModeModalOpen, setWorkModeModalOpen] = useState(false);
  const { pushToast } = useToast();

  const [selectedDateKey, setSelectedDateKey] = useState(todayKey);

  // Detect IST midnight rollover so Punch IN automatically re-enables on the next day
  useEffect(() => {
    const checkDateRollover = () => {
      const nextKey = toDateKeyIST(new Date().toISOString());
      if (nextKey !== todayKey) {
        setTodayKey(nextKey);
        setSelectedDateKey((prev) => (prev === todayKey ? nextKey : prev));
        setCooldownActive(false);
        setCooldownTimer(0);
        setSelectedWorkMode(null);
        setWorkModeModalOpen(false);
        onRefresh?.();
      }
    };
    const intervalId = setInterval(checkDateRollover, 30000);
    return () => clearInterval(intervalId);
  }, [todayKey, onRefresh]);
  const [calendarCursor, setCalendarCursor] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });

  useEffect(() => {
    let timerId;
    if (cooldownActive && cooldownTimer > 0) {
      timerId = setInterval(() => {
        setCooldownTimer((prev) => prev - 1);
      }, 1000);
    } else if (cooldownTimer === 0) {
      setCooldownActive(false);
    }
    return () => clearInterval(timerId);
  }, [cooldownActive, cooldownTimer]);

  useEffect(() => {
    const fetchHolidaysAndLeaves = async () => {
      try {
        const [holidaysRes, leavesRes] = await Promise.all([
          axios.get("/holidays"),
          axios.get("/leaves"),
        ]);
        setHolidays(holidaysRes.data || []);
        setUserLeaves(leavesRes.data || []);
      } catch (error) {
        console.error("Failed to fetch holidays or leaves", error);
      }
    };

    fetchHolidaysAndLeaves();

    // 5-second background polling for real-time leave status updates (Approved / Rejected)
    const intervalId = setInterval(fetchHolidaysAndLeaves, 5000);

    const handleLeaveStatusUpdated = () => fetchHolidaysAndLeaves();
    window.addEventListener("leaveStatusUpdated", handleLeaveStatusUpdated);

    return () => {
      clearInterval(intervalId);
      window.removeEventListener("leaveStatusUpdated", handleLeaveStatusUpdated);
    };
  }, []);

  const clockInLog = useMemo(
    () => todayLogs.find((l) => l.type === "IN") || null,
    [todayLogs]
  );
  const clockOutLog = useMemo(() => {
    const outs = todayLogs.filter((l) => l.type === "OUT");
    return outs.length > 0 ? outs[outs.length - 1] : null;
  }, [todayLogs]);

  const hasIn = Boolean(clockInLog);
  const hasOut = Boolean(clockOutLog);
  const todayWorkMode = useMemo(() => {
    const logWithMode = todayLogs.find((l) => l.type === "IN" && l.workMode);
    return logWithMode?.workMode || (isTodayRecord ? safeToday?.workMode : null) || null;
  }, [todayLogs, isTodayRecord, safeToday]);

  const showConfetti = (type) => {
    const colors = {
      IN: ["#16a34a", "#34d399"],
      OUT: ["#1677E8", "#38bdf8"],
      LEAVE: ["#facc15", "#f59e0b"],
    };
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.6 },
      colors: colors[type] || colors.LEAVE,
    });
  };

  const doMark = useCallback(
    async (type, reason = "", explicitWorkMode = null) => {
      const activeWorkMode =
        type === "IN" ? explicitWorkMode || selectedWorkMode : todayWorkMode;

      setActionError("");
      setLoading(true);
      try {
        const res = await onMark(type, reason, activeWorkMode);
        if (res?.ok) {
          const modeSuffix =
            activeWorkMode === "WFH"
              ? " (Work from Home)"
              : activeWorkMode === "WFO"
              ? " (Work from Office)"
              : "";
          const messages = {
            IN: {
              title: "Punched IN 👋",
              message: `You've punched in${modeSuffix}. Have a productive day!`,
            },
            OUT: {
              title: "Punched OUT 🌙",
              message: "You've punched out. Nice work today!",
            },
          };
          pushToast({
            ...(messages[type] || {
              title: "Saved",
              message: "Marked successfully",
            }),
            intent: "success",
          });
          showConfetti(type);
          if (type === "IN") {
            setWorkModeModalOpen(false);
            setCooldownActive(true);
            setCooldownTimer(Math.round(getCooldownDuration() / 1000));
          } else if (type === "OUT") {
            setCreateUpdateModalOpen(true);
            setCooldownActive(false);
            setCooldownTimer(0);
          }
        } else if (res?.requireWorkMode) {
          setWorkModeModalOpen(true);
        } else if (res?.requireReason) {
          setPending({ type, workMode: activeWorkMode });
          setModalOpen(true);
        } else {
          const msg = res?.message || "Something went wrong";
          setActionError(msg);
          pushToast({
            title: "Error",
            message: msg,
            intent: "error",
          });
        }
      } catch (err) {
        const msg = err?.message || "Please try again";
        setActionError(msg);
        pushToast({
          title: "Network Error",
          message: msg,
          intent: "error",
        });
      } finally {
        setLoading(false);
      }
    },
    [onMark, pushToast, selectedWorkMode, todayWorkMode]
  );

  const mainButtonAction = () => {
    if (!hasIn) {
      if (isHybrid && !selectedWorkMode) {
        setActionError("");
        setWorkModeModalOpen(true);
        return;
      }
      doMark("IN", "", selectedWorkMode);
    } else if (!hasOut) {
      doMark("OUT", "", todayWorkMode);
    } else {
      pushToast({
        title: "Attendance Completed",
        message: "Completed for today",
        intent: "info",
      });
    }
  };

  const isOnLeaveToday = isTodayRecord && safeToday?.status === "Leave";

  const mainButtonText = useMemo(() => {
    if (loading) return !hasIn ? "Punching IN..." : "Punching OUT...";
    if (hasIn && hasOut) return "Punch IN";
    if (cooldownActive) {
      const minutes = Math.floor(cooldownTimer / 60);
      const seconds = cooldownTimer % 60;
      return `Wait ${minutes}:${seconds < 10 ? "0" : ""}${seconds}`;
    }
    if (isOnLeaveToday) return "On Leave";
    return !hasIn ? "Punch IN" : "Punch OUT";
  }, [loading, cooldownActive, cooldownTimer, isOnLeaveToday, hasIn, hasOut]);

  const { logsByDate, holidaysByDate, leavesByDate } = useMemo(
    () => buildAttendanceMaps(recent, todayLogs, holidays, userLeaves),
    [recent, todayLogs, holidays, userLeaves]
  );

  // Monthly Attendance Analytics synchronized with active calendar month
  const monthlySummary = useMemo(() => {
    const { year, month } = calendarCursor;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const pad = (n) => String(n).padStart(2, "0");

    let presentDays = 0;
    let lateDays = 0;
    let absentDays = 0;
    let totalHours = 0;
    let wfoDays = 0;
    let wfhDays = 0;

    for (let day = 1; day <= daysInMonth; day++) {
      const key = `${year}-${pad(month + 1)}-${pad(day)}`;
      const logs = logsByDate[key] || [];
      const holiday = holidaysByDate[key];
      const leave = leavesByDate[key];
      const isPast = key < todayKey;
      const status = determineStatus(logs, holiday, leave, isPast);

      if (status === "Present") presentDays++;
      else if (status === "Late") lateDays++;
      else if (status === "Absent") absentDays++;

      const inLogMode = logs.find((l) => l.type === "IN" && l.workMode)?.workMode;
      if (inLogMode === "WFO") wfoDays++;
      else if (inLogMode === "WFH") wfhDays++;

      if (logs.length > 0) {
        const dayCalc = calculateSummary({ logs, flags: [] });
        if (dayCalc.totalHours > 0) {
          totalHours += dayCalc.totalHours;
        }
      }
    }

    const now = new Date();
    const isCurrentMonth =
      year === now.getFullYear() && month === now.getMonth();
    const contextLabel = isCurrentMonth
      ? "This Month"
      : new Intl.DateTimeFormat("en-US", {
          month: "short",
          year: "numeric",
        }).format(new Date(year, month, 1));

    return {
      presentDays,
      lateDays,
      absentDays,
      wfoDays,
      wfhDays,
      totalHoursFormatted: formatTotalHours(totalHours),
      contextLabel,
    };
  }, [calendarCursor, logsByDate, holidaysByDate, leavesByDate, todayKey]);

  const selectedDateLogs = useMemo(() => {
    const raw =
      selectedDateKey === todayKey
        ? todayLogs.length > 0
          ? todayLogs
          : logsByDate[selectedDateKey] || []
        : logsByDate[selectedDateKey] || [];
    return [...raw].sort(
      (a, b) => new Date(a.timestamp) - new Date(b.timestamp)
    );
  }, [selectedDateKey, todayKey, todayLogs, logsByDate]);

  const selectedHoliday = holidaysByDate[selectedDateKey];
  const selectedLeave = leavesByDate[selectedDateKey];

  const employeeName = admin?.name || "Employee";
  const employeeDesignation = admin?.designation || admin?.role || "Staff";
  const employeeInitials = getInitials(employeeName);

  // Workday Status Block (Center of Welcome Banner)
  const workdayStatus = useMemo(() => {
    if (isOnLeaveToday) {
      return {
        label: "On Leave",
        detail: "Approved leave recorded for today",
        dotColor: "bg-[#1677E8]",
        icon: CalendarDays,
        iconClass: "text-sky-300",
      };
    }
    if (hasIn && !hasOut) {
      return {
        label: "Punched IN",
        detail: `Punched in at ${formatTimeShortIST(clockInLog?.timestamp)} • Currently working`,
        dotColor: "bg-emerald-400",
        icon: CheckCircle2,
        iconClass: "text-emerald-400",
      };
    }
    if (hasIn && hasOut) {
      return {
        label: "Punched OUT",
        detail: `${formatTimeShortIST(clockInLog?.timestamp)} — ${formatTimeShortIST(clockOutLog?.timestamp)}`,
        dotColor: "bg-sky-400",
        icon: CheckCircle2,
        iconClass: "text-sky-300",
      };
    }
    return {
      label: "Not Started",
      detail: "Punch IN to mark your attendance",
      dotColor: "bg-emerald-400",
      icon: Clock,
      iconClass: "text-sky-300",
    };
  }, [isOnLeaveToday, hasIn, hasOut, clockInLog, clockOutLog]);

  const isPrimaryDisabled =
    loading ||
    (hasIn && hasOut) ||
    cooldownActive ||
    isOnLeaveToday;

  const WorkdayIcon = workdayStatus.icon;

  return (
    <div className="w-full max-w-7xl mx-auto space-y-4">
      {/* SECTION B: Full-Width Employee Welcome & Session Banner */}
      <motion.section
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#092344] via-[#102B50] to-[#153969] text-white shadow-sm border border-[#102B50]"
      >
        {/* Subtle right-side ambient accent */}
        <div className="absolute right-0 top-0 bottom-0 w-80 bg-gradient-to-l from-[#1677E8]/15 via-[#1677E8]/5 to-transparent pointer-events-none" />

        <div className="relative z-10 px-5 sm:px-6 py-4 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
          {/* ZONE 1 (LEFT): Avatar + Greeting + Name + Designation + Date */}
          <div className="flex items-center gap-4 min-w-0">
            <div className="relative shrink-0">
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#38bdf8] to-[#1677E8] border-[3px] border-white/25 shadow-lg overflow-hidden flex items-center justify-center text-white text-xl font-bold">
                {admin?.profilePicture ? (
                  <img
                    src={admin.profilePicture}
                    alt={employeeName}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                      const fallback = e.currentTarget.nextElementSibling;
                      if (fallback) fallback.style.display = "inline";
                    }}
                  />
                ) : null}
                <span style={{ display: admin?.profilePicture ? "none" : "inline" }}>
                  {employeeInitials}
                </span>
              </div>
              <span
                title={workdayStatus.label}
                className={`absolute bottom-0.5 right-0.5 w-4 h-4 rounded-full border-2 border-[#092344] ${workdayStatus.dotColor}`}
              />
            </div>

            <div className="min-w-0">
              <p className="text-xs sm:text-sm text-sky-200/90 font-medium">
                {getGreetingIST()}
              </p>
              <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight truncate">
                {employeeName} <span aria-hidden="true">👋</span>
              </h2>
              <p className="text-xs text-slate-300 mt-0.5 sm:truncate">
                {employeeDesignation} &bull;{" "}
                {new Date().toLocaleDateString("en-US", {
                  timeZone: "Asia/Kolkata",
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                  year: "numeric",
                })}
              </p>
            </div>
          </div>

          {/* ZONE 2 (CENTER): Workday Status Indicator */}
          <div className="xl:border-l xl:border-white/15 xl:pl-6 min-w-0 shrink-0">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-sky-300/80 block">
              Your Workday Status
            </span>
            <div className="flex items-center gap-2.5 mt-1.5">
              <div className="w-9 h-9 rounded-full bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                <WorkdayIcon className={`w-4 h-4 ${workdayStatus.iconClass}`} />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-base font-bold text-white leading-tight truncate">
                    {workdayStatus.label}
                  </p>
                  {todayWorkMode && (
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        todayWorkMode === "WFH"
                          ? "bg-purple-500/25 text-purple-100 border-purple-300/40"
                          : "bg-emerald-500/25 text-emerald-100 border-emerald-300/40"
                      }`}
                    >
                      {todayWorkMode === "WFH" ? (
                        <Home className="w-3 h-3" />
                      ) : (
                        <Building2 className="w-3 h-3" />
                      )}
                      <span>
                        {todayWorkMode === "WFH" ? "Work from Home" : "Work from Office"}
                      </span>
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-300 truncate mt-0.5">
                  {workdayStatus.detail}
                </p>
              </div>
            </div>
          </div>

          {/* ZONE 3 (RIGHT): Hybrid Selector + Compact Live Timer + Punch CTA */}
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 shrink-0">
            {isHybrid && !hasIn && !isOnLeaveToday && (
              <div
                className="flex items-center gap-1.5 bg-white/10 border border-white/20 rounded-xl p-1 backdrop-blur-xs"
                role="group"
                aria-label="Select today's work mode"
              >
                <button
                  type="button"
                  onClick={() => {
                    setSelectedWorkMode("WFO");
                    setActionError("");
                  }}
                  className={`px-2.5 py-2 rounded-lg text-[11px] font-bold inline-flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
                    selectedWorkMode === "WFO"
                      ? "bg-emerald-500 text-white shadow-sm"
                      : "text-sky-100 hover:bg-white/10"
                  }`}
                >
                  <Building2 className="w-3.5 h-3.5" />
                  <span>Office</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedWorkMode("WFH");
                    setActionError("");
                  }}
                  className={`px-2.5 py-2 rounded-lg text-[11px] font-bold inline-flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
                    selectedWorkMode === "WFH"
                      ? "bg-purple-500 text-white shadow-sm"
                      : "text-sky-100 hover:bg-white/10"
                  }`}
                >
                  <Home className="w-3.5 h-3.5" />
                  <span>Home</span>
                </button>
              </div>
            )}
            <div className="h-11 px-3 py-1.5 min-w-[136px] bg-white/10 border border-white/15 rounded-lg backdrop-blur-xs flex flex-col justify-center">
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-[9px] font-semibold uppercase tracking-wider text-sky-200/85 leading-none">
                  Current Time (IST)
                </span>
              </div>
              <ClockIST
                inline
                className="text-sm font-bold text-white tracking-tight leading-tight mt-0.5 whitespace-nowrap"
              />
            </div>

            <button
              type="button"
              onClick={mainButtonAction}
              disabled={isPrimaryDisabled}
              className={`h-11 px-4 rounded-lg font-semibold text-xs sm:text-sm text-white shadow-sm transition-all inline-flex items-center justify-center gap-1.5 border cursor-pointer whitespace-nowrap ${
                isPrimaryDisabled
                  ? "bg-white/15 text-white/70 border-white/15 cursor-not-allowed"
                  : !hasIn
                  ? "bg-[#1677E8] hover:bg-[#1264c9] border-transparent shadow-blue-950/30 active:scale-[0.99]"
                  : "bg-rose-600 hover:bg-rose-700 border-transparent shadow-rose-950/30 active:scale-[0.99]"
              }`}
            >
              {loading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (hasIn && hasOut) || (!cooldownActive && !isOnLeaveToday && !hasIn) ? (
                <Play className="w-3 h-3 fill-current" />
              ) : !cooldownActive && !isOnLeaveToday ? (
                <Square className="w-3 h-3 fill-current" />
              ) : null}
              <span>{mainButtonText}</span>
              {!isPrimaryDisabled && <ArrowRight className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* Inline Error Feedback inside Banner */}
        {actionError && (
          <div className="relative z-10 mx-5 sm:mx-7 mb-4 px-3.5 py-2.5 rounded-xl bg-rose-500/20 border border-rose-300/40 text-rose-100 text-xs flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-300" />
              <span>{actionError}</span>
            </div>
            <button
              type="button"
              onClick={() => setActionError("")}
              aria-label="Dismiss error"
              className="text-rose-200 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </motion.section>

      {/* SECTION D: Four Horizontal Attendance Analytics Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        <AnalyticsCard
          label="Present Days"
          value={monthlySummary.presentDays}
          context={
            isHybrid || monthlySummary.wfhDays > 0
              ? `${monthlySummary.wfoDays} Office • ${monthlySummary.wfhDays} Home`
              : monthlySummary.contextLabel
          }
          icon={CheckCircle2}
          iconWrap="bg-emerald-500 text-white"
          barColors={["bg-emerald-200", "bg-emerald-300", "bg-emerald-400", "bg-emerald-500"]}
        />
        <AnalyticsCard
          label="Late Days"
          value={monthlySummary.lateDays}
          context={monthlySummary.contextLabel}
          icon={Clock}
          iconWrap="bg-amber-400 text-white"
          barColors={["bg-amber-200", "bg-amber-300", "bg-amber-400", "bg-amber-500"]}
        />
        <AnalyticsCard
          label="Absent Days"
          value={monthlySummary.absentDays}
          context={monthlySummary.contextLabel}
          icon={XCircle}
          iconWrap="bg-rose-500 text-white"
          barColors={["bg-rose-200", "bg-rose-300", "bg-rose-400", "bg-rose-500"]}
        />
        <AnalyticsCard
          label="Work Hours"
          value={monthlySummary.totalHoursFormatted}
          context={monthlySummary.contextLabel}
          icon={CalendarClock}
          iconWrap="bg-[#1677E8] text-white"
          barColors={["bg-sky-200", "bg-sky-300", "bg-blue-400", "bg-[#1677E8]"]}
        />
      </section>

      {/* SECTION E: Split Attendance Workspace (Calendar | Today's Activity) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* LEFT PANEL: Attendance Calendar */}
        <div className="lg:col-span-6">
          <AttendanceCalendar
            recent={recent}
            todayLogs={todayLogs}
            holidays={holidays}
            userLeaves={userLeaves}
            selectedDateKey={selectedDateKey}
            onSelectDate={(key) => setSelectedDateKey(key)}
            onMonthChange={(year, month) => setCalendarCursor({ year, month })}
            loading={parentLoading}
          />
        </div>

        {/* RIGHT PANEL: Today's Activity Timeline */}
        <div className="lg:col-span-6 flex flex-col gap-4">
          {/* E2: Today's Activity Timeline */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="bg-gradient-to-r from-[#092344] to-[#102B50] px-4 sm:px-5 py-3 flex items-center justify-between gap-2 text-white">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-7 h-7 rounded-lg bg-[#1677E8] flex items-center justify-center shrink-0">
                  <Zap className="w-4 h-4 text-white" />
                </div>
                <h3 className="font-bold text-sm sm:text-base tracking-tight truncate">
                  {selectedDateKey === todayKey
                    ? "Today's Activity"
                    : `Activity — ${formatDateShortIST(selectedDateKey)}`}
                </h3>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                {selectedDateKey !== todayKey && (
                  <button
                    type="button"
                    onClick={() => setSelectedDateKey(todayKey)}
                    className="text-xs font-medium text-sky-200 hover:text-white cursor-pointer"
                  >
                    Today
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowAllActivityModal(true)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-sky-200 hover:text-white transition cursor-pointer"
                >
                  <span>View All</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="p-4 sm:p-5">
              {selectedDateLogs.length > 0 ? (
                <div className="relative space-y-3.5">
                  {selectedDateLogs.map((log, i) => {
                    const isIn = log.type === "IN";
                    const isOut = log.type === "OUT";
                    const isLast =
                      i === selectedDateLogs.length - 1 &&
                      !(selectedDateKey === todayKey && hasIn && !hasOut);
                    return (
                      <div
                        key={log._id || `${log.type}-${i}`}
                        className="relative flex items-start gap-3"
                      >
                        {!isLast && (
                          <span className="absolute left-4 top-8 -bottom-3.5 w-0.5 bg-slate-200" />
                        )}
                        <div
                          className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                            isIn
                              ? "bg-emerald-500 text-white"
                              : isOut
                              ? "bg-[#102B50] text-white"
                              : "bg-[#1677E8] text-white"
                          }`}
                        >
                          {isIn ? (
                            <CheckCircle2 className="w-4 h-4" />
                          ) : isOut ? (
                            <LogOut className="w-4 h-4" />
                          ) : (
                            <CalendarDays className="w-4 h-4" />
                          )}
                        </div>
                        <div className="w-16 shrink-0 pt-1 text-xs font-bold text-slate-700 tabular-nums">
                          {formatTimeShortIST(log.timestamp)}
                        </div>
                        <div className="flex-1 min-w-0 pt-0.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-bold text-[#102B50]">
                              {isIn
                                ? "Punched IN"
                                : isOut
                                ? "Punched OUT"
                                : "Leave Recorded"}
                            </p>
                            {log.workMode && (
                              <span
                                className={`inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full font-bold border ${
                                  log.workMode === "WFH"
                                    ? "bg-purple-50 text-purple-700 border-purple-200/80"
                                    : "bg-emerald-50 text-emerald-700 border-emerald-200/80"
                                }`}
                              >
                                {log.workMode === "WFH" ? (
                                  <Home className="w-2.5 h-2.5" />
                                ) : (
                                  <Building2 className="w-2.5 h-2.5" />
                                )}
                                <span>{log.workMode}</span>
                              </span>
                            )}
                            {log.reason && (
                              <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#EAF3FF] text-[#102B50] font-medium">
                                {log.reason}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {isIn
                              ? "You have successfully punched in for your shift."
                              : isOut
                              ? "You have successfully punched out for your shift."
                              : "Approved leave entry."}
                          </p>
                        </div>
                      </div>
                    );
                  })}

                  {selectedDateKey === todayKey && hasIn && !hasOut && (
                    <>
                      <div className="relative flex items-start gap-3">
                        <span className="absolute left-4 top-8 -bottom-3.5 w-0.5 bg-slate-200" />
                        <div className="relative z-10 w-8 h-8 rounded-full bg-slate-100 border border-slate-200 text-slate-500 flex items-center justify-center shrink-0">
                          <Clock className="w-4 h-4" />
                        </div>
                        <div className="w-16 shrink-0 pt-1 text-xs font-semibold text-slate-400 tabular-nums">
                          --:--
                        </div>
                        <div className="flex-1 min-w-0 pt-0.5">
                          <p className="text-sm font-bold text-slate-800">
                            Session In Progress
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            Keep up the great work!
                          </p>
                        </div>
                      </div>

                      <div className="relative flex items-start gap-3">
                        <div className="relative z-10 w-8 h-8 rounded-full bg-slate-100 border border-slate-200 text-slate-400 flex items-center justify-center shrink-0">
                          <Flag className="w-4 h-4" />
                        </div>
                        <div className="w-16 shrink-0 pt-1 text-xs font-semibold text-slate-400 tabular-nums">
                          --:--
                        </div>
                        <div className="flex-1 min-w-0 pt-0.5">
                          <p className="text-sm font-bold text-slate-700">
                            Punch OUT
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            Click &ldquo;Punch OUT&rdquo; when you finish your work.
                          </p>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              ) : selectedHoliday ? (
                <div className="flex items-center gap-3 p-3.5 rounded-xl bg-[#EAF3FF] border border-sky-200/70">
                  <CalendarDays className="w-5 h-5 text-[#1677E8] shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-[#102B50]">
                      Company Holiday — {selectedHoliday.title || selectedHoliday.name}
                    </p>
                    {selectedHoliday.description && (
                      <p className="text-xs text-slate-600 mt-0.5">
                        {selectedHoliday.description}
                      </p>
                    )}
                  </div>
                </div>
              ) : selectedLeave ? (
                <div className="flex items-center gap-3 p-3.5 rounded-xl bg-rose-50/80 border border-rose-200/70">
                  <Send className="w-5 h-5 text-rose-500 shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-slate-800">
                      Leave ({selectedLeave.leaveType || "Scheduled"}) —{" "}
                      {selectedLeave.status || "Pending"}
                    </p>
                    {selectedLeave.reason && (
                      <p className="text-xs text-slate-600 mt-0.5">
                        {selectedLeave.reason}
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                <div className="py-5 text-center rounded-xl bg-slate-50/90 border border-dashed border-slate-200">
                  <Clock className="w-6 h-6 text-slate-300 mx-auto mb-1.5" />
                  <p className="text-xs sm:text-sm font-medium text-slate-500">
                    {selectedDateKey === todayKey
                      ? "No activity recorded yet for today."
                      : `No activity recorded for ${formatDateShortIST(selectedDateKey)}.`}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Recent Activity Modal ("View All") */}
      <AnimatePresence>
        {showAllActivityModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg max-h-[80vh] flex flex-col overflow-hidden"
            >
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
                <div className="flex items-center gap-2">
                  <Zap className="w-4 h-4 text-[#1677E8]" />
                  <h3 className="font-bold text-[#102B50] text-sm sm:text-base">
                    Recent Attendance Activity
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAllActivityModal(false)}
                  aria-label="Close activity log"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-5 overflow-y-auto divide-y divide-slate-100">
                {recent && recent.length > 0 ? (
                  recent.slice(0, 30).map((log, idx) => (
                    <div
                      key={log._id || idx}
                      className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                            log.type === "IN"
                              ? "bg-emerald-50 text-emerald-600"
                              : log.type === "OUT"
                              ? "bg-[#EAF3FF] text-[#102B50]"
                              : "bg-amber-50 text-amber-600"
                          }`}
                        >
                          {log.type === "IN" ? (
                            <LogIn className="w-4 h-4" />
                          ) : (
                            <LogOut className="w-4 h-4" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-xs sm:text-sm font-semibold text-slate-800 truncate">
                              {log.type === "IN"
                                ? "Punched IN"
                                : log.type === "OUT"
                                ? "Punched OUT"
                                : "Leave"}
                            </p>
                            {log.workMode && (
                              <span
                                className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${
                                  log.workMode === "WFH"
                                    ? "bg-purple-50 text-purple-700 border-purple-200/80"
                                    : "bg-emerald-50 text-emerald-700 border-emerald-200/80"
                                }`}
                              >
                                {log.workMode}
                              </span>
                            )}
                          </div>
                          {log.reason && (
                            <p className="text-[11px] text-slate-500 truncate">
                              {log.reason}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-xs font-semibold text-slate-700 tabular-nums">
                          {formatTimeShortIST(log.timestamp)}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {formatDateShortIST(log.timestamp)}
                        </p>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-slate-500 text-center py-8">
                    No recent attendance records found.
                  </p>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Existing Modals Preserved */}
      <AnimatePresence>
        {workModeModalOpen && !hasIn && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4"
            onClick={() => {
              if (!loading) setWorkModeModalOpen(false);
            }}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 10 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl border border-slate-200/80 shadow-2xl w-full max-w-md overflow-hidden"
            >
              <div className="bg-gradient-to-r from-[#092344] via-[#102B50] to-[#153969] px-5 py-4 text-white flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold">Select Today&apos;s Work Mode</h3>
                  <p className="text-xs text-sky-200/90 mt-0.5">
                    Required for Hybrid employees before punching IN
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setWorkModeModalOpen(false)}
                  disabled={loading}
                  aria-label="Close work mode selection"
                  className="p-1.5 rounded-lg text-sky-200 hover:text-white hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 space-y-3">
                <button
                  type="button"
                  disabled={loading}
                  onClick={async () => {
                    setSelectedWorkMode("WFO");
                    await doMark("IN", "", "WFO");
                  }}
                  className="w-full p-4 rounded-xl border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/50 transition flex items-center gap-3.5 text-left cursor-pointer group"
                >
                  <div className="w-11 h-11 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 group-hover:bg-emerald-600 group-hover:text-white transition">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-slate-900">
                      Work from Office (WFO)
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      I am working from the company office today
                    </p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-600 shrink-0" />
                </button>

                <button
                  type="button"
                  disabled={loading}
                  onClick={async () => {
                    setSelectedWorkMode("WFH");
                    await doMark("IN", "", "WFH");
                  }}
                  className="w-full p-4 rounded-xl border border-slate-200 hover:border-purple-400 hover:bg-purple-50/50 transition flex items-center gap-3.5 text-left cursor-pointer group"
                >
                  <div className="w-11 h-11 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0 group-hover:bg-purple-600 group-hover:text-white transition">
                    <Home className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-slate-900">
                      Work from Home (WFH)
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      I am working remotely from home today
                    </p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-purple-600 shrink-0" />
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}

        {modalOpen && pending && (
          <ReasonModal
            type={pending.type}
            onClose={() => {
              setModalOpen(false);
              setPending(null);
            }}
            onSubmit={async (reason) => {
              setModalOpen(false);
              await doMark(pending.type, reason, pending.workMode || selectedWorkMode);
              setPending(null);
            }}
          />
        )}
      </AnimatePresence>

      <CreateDailyUpdateModal
        isOpen={isCreateUpdateModalOpen}
        onClose={() => setCreateUpdateModalOpen(false)}
        onUpdateCreated={() => {
          pushToast({
            title: "Daily Update Created",
            message: "Your daily update has been successfully recorded.",
            intent: "success",
          });
        }}
        admin={admin}
      />
    </div>
  );
}

const AnalyticsCard = ({
  label,
  value,
  context,
  icon: Icon,
  iconWrap,
  barColors = [],
}) => (
  <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs px-4 py-3 flex items-center justify-between gap-3 hover:shadow-md hover:border-slate-300/80 transition-all">
    <div className="flex items-center gap-3 min-w-0">
      <div
        className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 shadow-xs ${iconWrap}`}
      >
        <Icon className="w-5 h-5" />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-medium text-slate-500 truncate">{label}</p>
        <p className="text-xl font-bold text-[#102B50] leading-tight tabular-nums mt-0.5">
          {value}
        </p>
        <p className="text-[11px] text-slate-400 font-medium">
          {context}
        </p>
      </div>
    </div>

    <div className="flex items-end gap-1 h-8 shrink-0" aria-hidden="true">
      <span className={`w-1.5 h-3 rounded-t-sm ${barColors[0] || "bg-slate-200"}`} />
      <span className={`w-1.5 h-4 rounded-t-sm ${barColors[1] || "bg-slate-300"}`} />
      <span className={`w-1.5 h-6 rounded-t-sm ${barColors[2] || "bg-slate-400"}`} />
      <span className={`w-1.5 h-7 rounded-t-sm ${barColors[3] || "bg-slate-500"}`} />
    </div>
  </div>
);

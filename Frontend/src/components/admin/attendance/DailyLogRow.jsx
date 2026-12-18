import React, { useState, useMemo } from "react";
import { ChevronDown, Eye, Building2, Home } from "lucide-react";
import { calculateSummary } from "./calculateSummary";
import { safeDate } from "./normalizeTimestamp";
import StatusBadge from "./StatusBadge";

export default function DailyLogRow({ dailyLog, isAllStaff, staffList = [] }) {
  const [isOpen, setIsOpen] = useState(false);

  const summary = useMemo(() => calculateSummary(dailyLog), [dailyLog]);
  const dayWorkMode = useMemo(() => {
    if (dailyLog?.workMode) return dailyLog.workMode;
    const list = Array.isArray(dailyLog?.logs) ? dailyLog.logs : [];
    return list.find((l) => l.type === "IN" && l.workMode)?.workMode || null;
  }, [dailyLog]);

  const staffName = useMemo(() => {
    if (!dailyLog) return "Staff Member";

    // 1. Direct name from dailyLog
    if (dailyLog.name && dailyLog.name !== "Unknown") return dailyLog.name;
    if (dailyLog.adminName && dailyLog.adminName !== "Unknown") return dailyLog.adminName;
    if (dailyLog.admin_name && dailyLog.admin_name !== "Unknown") return dailyLog.admin_name;

    // 2. Name from dailyLog.adminId object
    if (dailyLog.adminId && typeof dailyLog.adminId === "object") {
      if (dailyLog.adminId.name && dailyLog.adminId.name !== "Unknown") return dailyLog.adminId.name;
      if (dailyLog.adminId.fullName && dailyLog.adminId.fullName !== "Unknown") return dailyLog.adminId.fullName;
      if (dailyLog.adminId.email) return dailyLog.adminId.email;
    }

    // 3. Match from staffList
    const targetId =
      typeof dailyLog.adminId === "string"
        ? dailyLog.adminId
        : dailyLog.adminId?._id || dailyLog.adminId?.id || dailyLog.admin_id;

    if (targetId && Array.isArray(staffList) && staffList.length > 0) {
      const match = staffList.find(
        (s) =>
          String(s._id) === String(targetId) ||
          String(s.id) === String(targetId) ||
          (dailyLog.adminId?.email && String(s.email) === String(dailyLog.adminId.email))
      );
      if (match) {
        if (match.name && match.name !== "Unknown") return match.name;
        if (match.fullName && match.fullName !== "Unknown") return match.fullName;
        if (match.email) return match.email;
      }
    }

    // 4. Fallback if adminId is string or email
    if (dailyLog.adminId?.email) return dailyLog.adminId.email;
    if (typeof dailyLog.adminId === "string" && dailyLog.adminId && !dailyLog.adminId.includes("-")) {
      return dailyLog.adminId;
    }

    return "Staff Member";
  }, [dailyLog, staffList]);

  return (
    <>
      <tr
        onClick={() => setIsOpen(!isOpen)}
        className="border-b border-slate-100 hover:bg-sky-50/40 cursor-pointer transition-colors"
      >
        {isAllStaff && (
          <td className="p-4 font-semibold text-slate-900">
            {staffName}
          </td>
        )}
        <td className="p-4 text-slate-700 font-medium">{dailyLog.date}</td>
        <td className="p-4">
          <StatusBadge status={summary.status} />
        </td>
        <td className="p-4 whitespace-nowrap">
          {dayWorkMode === "WFH" ? (
            <span
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-200/80"
              title="Work from Home"
            >
              <Home className="w-3 h-3" />
              <span>WFH</span>
            </span>
          ) : dayWorkMode === "WFO" ? (
            <span
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80"
              title="Work from Office"
            >
              <Building2 className="w-3 h-3" />
              <span>WFO</span>
            </span>
          ) : (
            <span className="text-xs text-slate-400">—</span>
          )}
        </td>
        <td className="p-4 text-slate-600 font-mono text-xs">
          {summary.clockIn ?
            summary.clockIn.toLocaleTimeString("en-IN", {
              timeZone: "Asia/Kolkata",
            })
          : "—"}
        </td>
        <td className="p-4 text-slate-600 font-mono text-xs">
          {summary.clockOut ?
            summary.clockOut.toLocaleTimeString("en-IN", {
              timeZone: "Asia/Kolkata",
            })
          : "—"}
        </td>
        <td className="p-4 font-semibold text-slate-800 tabular-nums">
          {summary.totalHours.toFixed(2)} hrs
        </td>
        <td className="p-4 text-right">
          <button
            type="button"
            className="w-8 h-8 rounded-full bg-sky-50 hover:bg-sky-100 text-[#018ffc] inline-flex items-center justify-center transition shadow-2xs cursor-pointer"
            title="Toggle Details"
            onClick={(e) => {
              e.stopPropagation();
              setIsOpen(!isOpen);
            }}
          >
            <Eye className="w-4 h-4" />
          </button>
        </td>
      </tr>

      {isOpen && (
        <tr className="bg-slate-50">
          <td colSpan={isAllStaff ? 8 : 7} className="p-4">
            <div className="space-y-3">
              {(Array.isArray(dailyLog.logs) ? [...dailyLog.logs] : [])
                .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
                .map((log, i) => (
                  <div
                    key={i}
                    className="flex flex-col gap-1 p-3 border rounded-lg bg-white shadow-sm"
                  >
                    <div className="flex justify-between text-sm">
                      <span className="inline-flex items-center gap-2">
                        <span
                          className={`font-semibold ${
                            log.type === "IN" ? "text-green-600" : "text-red-600"
                          }`}
                        >
                          {log.type}
                        </span>
                        {log.workMode && (
                          <span
                            className={`text-[11px] px-2 py-0.5 rounded-full font-semibold border ${
                              log.workMode === "WFH"
                                ? "bg-purple-50 text-purple-700 border-purple-200"
                                : "bg-emerald-50 text-emerald-700 border-emerald-200"
                            }`}
                          >
                            {log.workMode === "WFH" ? "Work from Home" : "Work from Office"}
                          </span>
                        )}
                      </span>
                      <span className="text-slate-600">
                        {safeDate(log.timestamp)?.toLocaleString("en-IN", {
                          timeZone: "Asia/Kolkata",
                        })}
                      </span>
                    </div>
                    {log.reason && (
                      <div className="text-xs text-slate-600 italic break-words">
                        {log.reason}
                      </div>
                    )}
                  </div>
                ))}
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

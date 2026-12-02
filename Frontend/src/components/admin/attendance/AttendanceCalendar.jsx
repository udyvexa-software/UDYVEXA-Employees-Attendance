/* eslint-disable react-refresh/only-export-components */
import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon } from "lucide-react";

const statusStyles = {
  Present: { dot: "bg-emerald-500", legend: "Present" },
  Late: { dot: "bg-amber-400", legend: "Late" },
  Leave: { dot: "bg-rose-500", legend: "Leave" },
  Absent: { dot: "bg-rose-500", legend: "Absent" },
  Holiday: { dot: "bg-[#018ffc]", legend: "Holiday" },
  Default: { dot: "bg-transparent", legend: "No Record" },
};

export function toLocalDateKey(dt) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;
}

export function toDateKeyIST(iso) {
  if (!iso) return "";
  if (typeof iso === "string" && /^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    return iso;
  }
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso).slice(0, 10);
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(d);
  } catch {
    return String(iso).slice(0, 10);
  }
}

export function toISTMinutes(iso) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return 0;
  const timeStr = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
  const [rawH, m] = timeStr.split(":").map(Number);
  const h = rawH === 24 ? 0 : rawH;
  return h * 60 + m;
}

export function determineStatus(logs, holiday, leave, isPast) {
  if (holiday) return "Holiday";
  if (leave || logs.some((l) => l.type === "LEAVE")) return "Leave";
  const inLogs = logs.filter((l) => l.type === "IN");
  if (!inLogs.length) return isPast ? "Absent" : "Default";
  const time = toISTMinutes(inLogs[0].timestamp);
  const cutoff = 10 * 60 + 5; // 10:05 AM IST (matches backend !isTimeBefore(10, 5))
  return time < cutoff ? "Present" : "Late";
}

export function buildAttendanceMaps(recent = [], todayLogs = [], holidays = [], userLeaves = []) {
  const logsByDate = {};
  const seenKeys = new Set();
  const all = [...recent, ...todayLogs];

  for (const l of all) {
    const key = toDateKeyIST(l.timestamp);
    if (!key) continue;
    const dedupKey = `${key}|${l.type}|${l.timestamp}`;
    if (seenKeys.has(dedupKey)) continue;
    seenKeys.add(dedupKey);
    logsByDate[key] = logsByDate[key] || [];
    logsByDate[key].push(l);
  }

  const holidaysByDate = {};
  for (const h of holidays) {
    const key = toDateKeyIST(h.date);
    if (!key) continue;
    holidaysByDate[key] = h;
  }

  const leavesByDate = {};
  for (const leave of userLeaves) {
    if (leave.status !== "approved") continue;
    const startStr = String(leave.startDate || "").slice(0, 10);
    const endStr = String(leave.endDate || leave.startDate || "").slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(startStr)) continue;

    const [sy, sm, sd] = startStr.split("-").map(Number);
    const [ey, em, ed] = (endStr && /^\d{4}-\d{2}-\d{2}$/.test(endStr) ? endStr : startStr)
      .split("-")
      .map(Number);
    const curr = new Date(Date.UTC(sy, sm - 1, sd));
    const end = new Date(Date.UTC(ey, em - 1, ed));

    let count = 0;
    while (curr <= end && count < 60) {
      const pad = (n) => String(n).padStart(2, "0");
      const key = `${curr.getUTCFullYear()}-${pad(curr.getUTCMonth() + 1)}-${pad(curr.getUTCDate())}`;
      leavesByDate[key] = leave;
      curr.setUTCDate(curr.getUTCDate() + 1);
      count++;
    }
  }

  return { logsByDate, holidaysByDate, leavesByDate };
}

export default function AttendanceCalendar({
  recent = [],
  todayLogs = [],
  holidays = [],
  userLeaves = [],
  showReason,
  selectedDateKey,
  onSelectDate,
  onMonthChange,
  loading = false,
}) {
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });

  const { logsByDate, holidaysByDate, leavesByDate } = useMemo(
    () => buildAttendanceMaps(recent, todayLogs, holidays, userLeaves),
    [recent, todayLogs, holidays, userLeaves]
  );

  const monthDate = new Date(cursor.year, cursor.month, 1);
  const monthLabel = new Intl.DateTimeFormat("en-IN", {
    month: "long",
    year: "numeric",
  }).format(monthDate);

  const todayKey = toDateKeyIST(new Date().toISOString());

  const changeMonth = (offset) => {
    const d = new Date(cursor.year, cursor.month + offset, 1);
    const next = { year: d.getFullYear(), month: d.getMonth() };
    setCursor(next);
    onMonthChange?.(next.year, next.month);
  };

  const goToToday = () => {
    const now = new Date();
    const next = { year: now.getFullYear(), month: now.getMonth() };
    setCursor(next);
    onMonthChange?.(next.year, next.month);
    onSelectDate?.(todayKey);
  };

  const cells = useMemo(() => {
    const year = cursor.year;
    const month = cursor.month;
    const firstDay = new Date(year, month, 1);
    const offset = firstDay.getDay();
    const start = new Date(year, month, 1 - offset);
    return Array.from({ length: 42 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d;
    });
  }, [cursor]);

  const activeSelectedKey = selectedDateKey || todayKey;

  const hasRecordsInMonth = useMemo(() => {
    const prefix = `${cursor.year}-${String(cursor.month + 1).padStart(2, "0")}-`;
    return (
      Object.keys(logsByDate).some((k) => k.startsWith(prefix)) ||
      Object.keys(holidaysByDate).some((k) => k.startsWith(prefix)) ||
      Object.keys(leavesByDate).some((k) => k.startsWith(prefix))
    );
  }, [cursor, logsByDate, holidaysByDate, leavesByDate]);

  return (
    <div className="w-full rounded-2xl border border-slate-200/80 bg-white shadow-xs overflow-hidden flex flex-col">
      {/* Deep Navy Header Bar (#102B50 / #092344) */}
      <div className="bg-gradient-to-r from-[#092344] to-[#102B50] px-4 sm:px-5 py-3 flex items-center justify-between gap-2 text-white">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
            <CalendarIcon className="w-4 h-4 text-sky-300" />
          </div>
          <h3 className="text-sm sm:text-base font-bold tracking-tight truncate">
            Attendance Calendar
          </h3>
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => changeMonth(-1)}
            aria-label="Previous month"
            className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => changeMonth(1)}
            aria-label="Next month"
            className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={goToToday}
            className="ml-1 px-3 py-1 rounded-full bg-[#1677E8] hover:bg-[#1264c9] text-white text-xs font-semibold transition-colors shadow-xs cursor-pointer"
          >
            Today
          </button>
        </div>
      </div>

      {/* Calendar Body */}
      <div className="p-4 bg-white relative">
        <div>
          {/* Month & Year Heading */}
          <div className="flex items-center justify-between mb-2.5">
            <h4 className="text-base font-bold text-[#102B50]">
              {monthLabel}
            </h4>
            {!loading && !hasRecordsInMonth && (
              <span className="text-[11px] font-medium text-slate-400">
                No records this month
              </span>
            )}
          </div>

          {loading ? (
            <div className="grid grid-cols-7 gap-2 py-3">
              {Array.from({ length: 35 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-9 rounded-xl bg-slate-100 animate-pulse"
                />
              ))}
            </div>
          ) : (
            <>
              {/* Weekdays */}
              <div className="grid grid-cols-7 gap-1 text-xs font-semibold text-slate-500 mb-1.5 text-center">
                {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
                  <div key={day} className="py-1">
                    {day}
                  </div>
                ))}
              </div>

              {/* Dates Grid */}
              <div className="grid grid-cols-7 gap-1">
                {cells.map((dt, i) => {
                  const key = toLocalDateKey(dt);
                  const logs = logsByDate[key] || [];
                  const holiday = holidaysByDate[key];
                  const leave = leavesByDate[key];
                  const isCurrentMonth = dt.getMonth() === cursor.month;
                  const isPast = key < todayKey;
                  const isToday = key === todayKey;
                  const isSelected = key === activeSelectedKey;
                  const status = determineStatus(logs, holiday, leave, isPast);

                  const dotClass =
                    statusStyles[status]?.dot || statusStyles.Default.dot;
                  const showDot =
                    isCurrentMonth &&
                    (!isFuture(key, todayKey) || status === "Holiday" || status === "Leave");

                  return (
                    <motion.button
                      key={key || i}
                      type="button"
                      whileTap={{ scale: 0.95 }}
                      onClick={() => {
                        onSelectDate?.(key, { logs, holiday, leave, status });
                        if (
                          showReason &&
                          (!isFuture(key, todayKey) || status === "Holiday" || status === "Leave")
                        ) {
                          showReason(
                            holiday
                              ? `Holiday: ${holiday.title || holiday.name || "Company Holiday"}`
                              : leave
                              ? `Leave (${leave.leaveType || "Applied"}): ${leave.reason || "Approved Leave"}`
                              : logs.length > 0
                              ? buildReasonText(logs)
                              : "No logs recorded for this date"
                          );
                        }
                      }}
                      className={`flex flex-col items-center justify-center h-9 sm:h-10 rounded-xl transition-colors cursor-pointer ${
                        isSelected && !isToday
                          ? "bg-[#EAF3FF] ring-1 ring-[#1677E8]/50"
                          : "hover:bg-slate-50"
                      }`}
                    >
                      <span
                        className={`w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center rounded-full text-xs sm:text-sm transition-all ${
                          isToday
                            ? "bg-[#1677E8] text-white font-bold shadow-sm shadow-blue-500/30"
                            : isSelected
                            ? "text-[#102B50] font-bold"
                            : isCurrentMonth
                            ? "text-slate-700 font-medium"
                            : "text-slate-300 font-normal"
                        }`}
                      >
                        {dt.getDate()}
                      </span>
                      <span
                        className={`w-1.5 h-1.5 rounded-full mt-0.5 ${
                          showDot ? dotClass : "bg-transparent"
                        }`}
                      />
                    </motion.button>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* Legend */}
        <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center flex-wrap gap-x-5 gap-y-2 text-xs text-slate-600 justify-center">
          <Legend dotClass={statusStyles.Present.dot} label="Present" />
          <Legend dotClass={statusStyles.Late.dot} label="Late" />
          <Legend dotClass={statusStyles.Leave.dot} label="Leave / Absent" />
          <Legend dotClass={statusStyles.Holiday.dot} label="Holiday" />
        </div>
      </div>
    </div>
  );
}

function isFuture(key, todayKey) {
  return key > todayKey;
}

const Legend = ({ dotClass, label }) => (
  <div className="flex items-center gap-1.5 font-medium">
    <span className={`w-2.5 h-2.5 rounded-full ${dotClass}`} />
    <span>{label}</span>
  </div>
);

function buildReasonText(logs) {
  return logs
    .map((l) => {
      let text = `${l.type} — ${new Date(l.timestamp).toLocaleTimeString(
        "en-IN",
        { timeZone: "Asia/Kolkata" }
      )}`;
      if (l.reason) text += ` (${l.reason})`;
      return text;
    })
    .join("\n");
}

import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";

const statusStyles = {
  Present: { dot: "bg-green-500", legend: "Present" },
  Late: { dot: "bg-yellow-500", legend: "Late" },
  Leave: { dot: "bg-red-500", legend: "Leave" },
  Absent: { dot: "bg-red-500", legend: "Absent" }, // Still defined for legend
  Holiday: { dot: "bg-blue-500", legend: "Holiday" },
  Default: { dot: "bg-transparent", legend: "No Record" },
};

export default function AttendanceCalendar({
  recent = [],
  todayLogs = [],
  holidays = [],
  userLeaves = [],
  showReason,
}) {
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });

  const logsByDate = useMemo(() => {
    const map = {};
    const all = [...recent, ...todayLogs];
    for (const l of all) {
      const key = toDateKeyIST(l.timestamp);
      if (!key) continue;
      map[key] = map[key] || [];
      map[key].push(l);
    }
    return map;
  }, [recent, todayLogs]);

  const holidaysByDate = useMemo(() => {
    const map = {};
    for (const h of holidays) {
      const key = toDateKeyIST(h.date);
      if (!key) continue;
      map[key] = h;
    }
    return map;
  }, [holidays]);

  const leavesByDate = useMemo(() => {
    const map = {};
    for (const leave of userLeaves) {
      if (leave.status === "rejected") continue;
      const startStr = String(leave.startDate || "").slice(0, 10);
      const endStr = String(leave.endDate || leave.startDate || "").slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(startStr)) continue;

      const [sy, sm, sd] = startStr.split("-").map(Number);
      const [ey, em, ed] = (endStr && /^\d{4}-\d{2}-\d{2}$/.test(endStr) ? endStr : startStr).split("-").map(Number);
      const curr = new Date(Date.UTC(sy, sm - 1, sd));
      const end = new Date(Date.UTC(ey, em - 1, ed));

      let count = 0;
      while (curr <= end && count < 60) {
        const pad = (n) => String(n).padStart(2, "0");
        const key = `${curr.getUTCFullYear()}-${pad(curr.getUTCMonth() + 1)}-${pad(curr.getUTCDate())}`;
        map[key] = leave;
        curr.setUTCDate(curr.getUTCDate() + 1);
        count++;
      }
    }
    return map;
  }, [userLeaves]);

  const monthDate = new Date(cursor.year, cursor.month, 1);
  const monthLabel = new Intl.DateTimeFormat("en-IN", {
    month: "long",
    year: "numeric",
  }).format(monthDate);

  const changeMonth = (offset) => {
    const d = new Date(cursor.year, cursor.month + offset, 1);
    setCursor({ year: d.getFullYear(), month: d.getMonth() });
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

  const todayKey = toDateKeyIST(new Date().toISOString());

  return (
    <div className="w-full mt-8">
      <div className="bg-linear-to-br from-blue-100 to-indigo-100 rounded-2xl shadow-lg border border-blue-100 p-4 md:p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-slate-800">{monthLabel}</h3>
          <div className="flex items-center gap-2">
            <button
              onClick={() => changeMonth(-1)}
              className="p-2 rounded-full hover:bg-slate-100 text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              onClick={() => changeMonth(1)}
              className="p-2 rounded-full hover:bg-slate-100 text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Weekdays */}
        <div className="grid grid-cols-7 gap-2 text-xs font-medium text-slate-500 mb-2 text-center">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
            <div key={day}>{day}</div>
          ))}
        </div>

        {/* Calendar body */}
        <div className="grid grid-cols-7 gap-y-2">
          {cells.map((dt, i) => {
            const key = toDateKeyIST(dt.toISOString());
            const logs = logsByDate[key] || [];
            const holiday = holidaysByDate[key];
            const leave = leavesByDate[key];
            const isCurrentMonth = dt.getMonth() === cursor.month;
            const isPast = key < todayKey;
            const isToday = key === todayKey;
            const isFuture = key > todayKey;
            const status = determineStatus(logs, holiday, leave, isPast);

            const dotClass =
              statusStyles[status]?.dot || statusStyles.Default.dot;

            return (
              <motion.div
                key={i}
                whileTap={{ scale: 0.95 }}
                onClick={() =>
                  (!isFuture || status === "Holiday" || status === "Leave") &&
                  showReason(
                    holiday
                      ? `Holiday: ${holiday.title || holiday.name || "Company Holiday"}`
                      : leave
                      ? `Leave (${leave.leaveType || "Applied"}): ${leave.reason || "Approved Leave"}`
                      : logs.length > 0
                      ? buildReasonText(logs)
                      : "No logs for this date"
                  )
                }
                className={`flex flex-col items-center justify-center h-12 rounded-lg cursor-pointer transition-colors ${
                  isFuture && status !== "Holiday" && status !== "Leave"
                    ? "opacity-50 cursor-default"
                    : "hover:bg-blue-100"
                }`}
              >
                <span
                  className={`w-8 h-8 flex items-center justify-center rounded-full text-sm ${
                    isCurrentMonth ? "text-slate-700" : "text-slate-400"
                  } ${
                    isToday
                      ? "bg-indigo-600 text-white font-semibold shadow"
                      : ""
                  }`}
                >
                  {dt.getDate()}
                </span>
                <div
                  className={`w-1.5 h-1.5 rounded-full mt-1 ${
                    isFuture && status !== "Holiday" && status !== "Leave"
                      ? "bg-transparent"
                      : dotClass
                  }`}
                ></div>
              </motion.div>
            );
          })}
        </div>

        {/* Legend */}
        <div className="mt-4 flex items-center flex-wrap gap-x-4 gap-y-2 text-xs text-slate-600 justify-center">
          <Legend dotClass={statusStyles.Present.dot} label="Present" />
          <Legend dotClass={statusStyles.Late.dot} label="Late" />
          <Legend dotClass={statusStyles.Leave.dot} label="Leave / Absent" />
          <Legend dotClass={statusStyles.Holiday.dot} label="Holiday" />
        </div>
      </div>
    </div>
  );
}

const Legend = ({ dotClass, label }) => (
  <div className="flex items-center gap-2">
    <div className={`w-2 h-2 rounded-full ${dotClass}`} />
    <span>{label}</span>
  </div>
);

function toDateKeyIST(iso) {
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

function determineStatus(logs, holiday, leave, isPast) {
  if (holiday) return "Holiday";
  if (leave || logs.some((l) => l.type === "LEAVE")) return "Leave";
  const inLogs = logs.filter((l) => l.type === "IN");
  if (!inLogs.length) return isPast ? "Absent" : "Default";
  const time = toISTMinutes(inLogs[0].timestamp);
  const cutoff = 10 * 60 + 5; // 10:05 AM IST
  return time <= cutoff ? "Present" : "Late";
}

function toISTMinutes(iso) {
  const d = new Date(iso);
  const timeStr = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
  const [h, m] = timeStr.split(":").map(Number);
  return h * 60 + m;
}

function buildReasonText(logs) {
  return logs
    .map((l) => {
      let text = `${l.type} — ${new Date(l.timestamp).toLocaleTimeString(
        "en-IN"
      )}`;
      if (l.reason) text += ` (${l.reason})`;
      return text;
    })
    .join("\n");
}

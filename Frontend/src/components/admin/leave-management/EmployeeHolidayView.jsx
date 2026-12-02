import React, { useState, useMemo } from "react";
import {
  Calendar,
  CalendarDays,
  History,
  PartyPopper,
  Search,
  Sparkles,
  Sun,
} from "lucide-react";
import { toDateKeyIST } from "../attendance/AttendanceCalendar";

const parseCalendarDate = (dateString) => {
  if (!dateString) return null;
  if (typeof dateString === "string" && /^\d{4}-\d{2}-\d{2}$/.test(dateString.trim())) {
    return new Date(`${dateString.trim()}T06:00:00Z`);
  }
  const d = new Date(dateString);
  return isNaN(d.getTime()) ? null : d;
};

const formatDateDisplay = (dateString) => {
  if (!dateString) return "—";
  const date = parseCalendarDate(dateString);
  if (!date) return dateString;
  return date.toLocaleDateString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

const formatDayName = (dateString) => {
  if (!dateString) return "—";
  const date = parseCalendarDate(dateString);
  if (!date) return "—";
  return date.toLocaleDateString("en-IN", {
    timeZone: "Asia/Kolkata",
    weekday: "long",
  });
};

const getMonthDayParts = (dateString) => {
  const date = parseCalendarDate(dateString);
  if (!date) return { month: "---", day: "--" };
  return {
    month: date
      .toLocaleDateString("en-US", { timeZone: "Asia/Kolkata", month: "short" })
      .toUpperCase(),
    day: new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
    }).format(date),
  };
};

const getDaysRemainingLabel = (dateStr, todayStr) => {
  if (!dateStr) return "";
  if (dateStr === todayStr) return "Today";
  if (dateStr < todayStr) return "Completed";
  const diffDays = Math.round(
    (Date.parse(`${dateStr}T00:00:00Z`) - Date.parse(`${todayStr}T00:00:00Z`)) /
      (1000 * 60 * 60 * 24)
  );
  if (diffDays === 1) return "Tomorrow";
  return `In ${diffDays} days`;
};

export default function EmployeeHolidayView({ holidays = [] }) {
  const [searchTerm, setSearchTerm] = useState("");
  const [timeFilter, setTimeFilter] = useState("all");

  const todayStr = useMemo(() => toDateKeyIST(new Date().toISOString()), []);

  const sortedHolidays = useMemo(() => {
    return [...holidays].sort((a, b) =>
      toDateKeyIST(a.date).localeCompare(toDateKeyIST(b.date))
    );
  }, [holidays]);

  const stats = useMemo(() => {
    const upcoming = sortedHolidays.filter(
      (h) => toDateKeyIST(h.date) >= todayStr
    );
    const past = sortedHolidays.filter(
      (h) => toDateKeyIST(h.date) < todayStr
    );
    return {
      total: sortedHolidays.length,
      upcomingCount: upcoming.length,
      pastCount: past.length,
      nextHoliday: upcoming[0] || null,
    };
  }, [sortedHolidays, todayStr]);

  const filteredHolidays = useMemo(() => {
    const lower = searchTerm.toLowerCase().trim();
    return sortedHolidays.filter((h) => {
      const hDate = toDateKeyIST(h.date);
      const matchesTime =
        timeFilter === "all" ||
        (timeFilter === "upcoming" && hDate >= todayStr) ||
        (timeFilter === "past" && hDate < todayStr);
      const matchesSearch =
        !lower ||
        (h.title || "").toLowerCase().includes(lower) ||
        hDate.includes(lower);
      return matchesTime && matchesSearch;
    });
  }, [sortedHolidays, searchTerm, timeFilter, todayStr]);

  const nextHolidayDateStr = stats.nextHoliday
    ? toDateKeyIST(stats.nextHoliday.date)
    : "";

  return (
    <div className="space-y-5">
      {/* Spotlight Banner + KPI Strip */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Next Holiday Spotlight */}
        <div className="lg:col-span-6 rounded-3xl bg-gradient-to-r from-[#092344] via-[#102B50] to-[#174074] text-white p-6 border border-[#102B50] shadow-sm flex items-center justify-between gap-4 relative overflow-hidden">
          <div className="space-y-1.5 relative z-10 min-w-0">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-sky-400/20 text-sky-200 border border-sky-300/25">
              <Sparkles className="w-3 h-3" />
              Next Company Holiday
            </span>
            <h3 className="text-xl sm:text-2xl font-black tracking-tight truncate">
              {stats.nextHoliday?.title || "No Upcoming Holidays"}
            </h3>
            <p className="text-xs sm:text-sm text-sky-100/85">
              {stats.nextHoliday
                ? `${formatDateDisplay(stats.nextHoliday.date)} • ${formatDayName(
                    stats.nextHoliday.date
                  )}`
                : "All scheduled holidays for the period are complete."}
            </p>
          </div>
          {stats.nextHoliday && (
            <div className="shrink-0 text-center bg-white/10 backdrop-blur-xs border border-white/15 rounded-2xl px-4 py-3 relative z-10">
              <PartyPopper className="w-5 h-5 text-amber-300 mx-auto mb-1" />
              <p className="text-xs font-bold text-white whitespace-nowrap">
                {getDaysRemainingLabel(nextHolidayDateStr, todayStr)}
              </p>
            </div>
          )}
        </div>

        {/* 3 Metric Cards */}
        <div className="lg:col-span-6 grid grid-cols-3 gap-3">
          <div className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200/80 shadow-xs flex flex-col justify-between">
            <div className="w-9 h-9 rounded-xl bg-sky-50 text-[#018ffc] flex items-center justify-center border border-sky-100">
              <Calendar className="w-4 h-4" />
            </div>
            <div className="mt-3">
              <p className="text-2xl font-black text-slate-900 tabular-nums">
                {stats.total}
              </p>
              <p className="text-xs font-semibold text-slate-500">Total Listed</p>
            </div>
          </div>

          <div className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200/80 shadow-xs flex flex-col justify-between">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100">
              <Sun className="w-4 h-4" />
            </div>
            <div className="mt-3">
              <p className="text-2xl font-black text-slate-900 tabular-nums">
                {stats.upcomingCount}
              </p>
              <p className="text-xs font-semibold text-slate-500">Upcoming</p>
            </div>
          </div>

          <div className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200/80 shadow-xs flex flex-col justify-between">
            <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center border border-slate-200">
              <History className="w-4 h-4" />
            </div>
            <div className="mt-3">
              <p className="text-2xl font-black text-slate-900 tabular-nums">
                {stats.pastCount}
              </p>
              <p className="text-xs font-semibold text-slate-500">Completed</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white rounded-2xl p-3.5 shadow-xs border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          {[
            { id: "all", label: "All Holidays" },
            { id: "upcoming", label: "Upcoming" },
            { id: "past", label: "Completed" },
          ].map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={() => setTimeFilter(pill.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                timeFilter === pill.id
                  ? "bg-[#102B50] text-white shadow-2xs"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>

        <div className="flex items-center bg-slate-50/80 px-3.5 py-2 rounded-xl border border-slate-200 w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            type="text"
            placeholder="Search holiday name or date..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="bg-transparent outline-none ml-2 text-xs sm:text-sm text-slate-700 font-medium w-full placeholder:text-slate-400"
          />
        </div>
      </div>

      {/* Holiday Cards Grid */}
      {filteredHolidays.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredHolidays.map((holiday) => {
            const hDateStr = toDateKeyIST(holiday.date);
            const isUpcoming = hDateStr >= todayStr;
            const { month, day } = getMonthDayParts(holiday.date);
            const countdownLabel = getDaysRemainingLabel(hDateStr, todayStr);

            return (
              <div
                key={holiday._id || holiday.id}
                className={`bg-white rounded-2xl border p-4 flex items-center justify-between gap-3 transition-all hover:shadow-md ${
                  isUpcoming
                    ? "border-slate-200/90 hover:border-sky-300"
                    : "border-slate-200/60 opacity-80"
                }`}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div
                    className={`w-13 h-13 rounded-2xl flex flex-col items-center justify-center shrink-0 border ${
                      isUpcoming
                        ? "bg-sky-50 border-sky-200 text-[#102B50]"
                        : "bg-slate-100 border-slate-200 text-slate-500"
                    }`}
                  >
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#018ffc]">
                      {month}
                    </span>
                    <span className="text-lg font-black leading-none mt-0.5 tabular-nums">
                      {day}
                    </span>
                  </div>

                  <div className="min-w-0">
                    <h4 className="text-sm font-bold text-slate-900 truncate">
                      {holiday.title}
                    </h4>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {formatDayName(holiday.date)} • {formatDateDisplay(holiday.date)}
                    </p>
                  </div>
                </div>

                <span
                  className={`shrink-0 text-[11px] font-bold px-2.5 py-1 rounded-full ${
                    isUpcoming
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : "bg-slate-100 text-slate-500 border border-slate-200"
                  }`}
                >
                  {countdownLabel}
                </span>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200/80 py-14 text-center">
          <CalendarDays className="w-8 h-8 text-slate-300 mx-auto mb-2" />
          <p className="font-bold text-slate-700 text-sm">No holidays found</p>
          <p className="text-xs text-slate-400 mt-1">
            Try clearing your search or filter selection.
          </p>
        </div>
      )}
    </div>
  );
}

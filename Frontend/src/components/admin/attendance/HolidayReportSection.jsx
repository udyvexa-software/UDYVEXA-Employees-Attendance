import React, { useState, useEffect, useMemo } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  CalendarDays,
  Calendar,
  Sparkles,
  Search,
  History,
  PartyPopper,
  Sun,
  Gift,
  Clock,
} from "lucide-react";
import axios from "../../../axiosConfig";
import { useToast } from "./Toast";

import { toDateKeyIST } from "./AttendanceCalendar";

export default function HolidayReportSection({ setShowHolidaysReport }) {
  const [holidays, setHolidays] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const { pushToast } = useToast();

  const fetchHolidays = async () => {
    try {
      const response = await axios.get("/holidays/desc");
      const list = response.data || [];
      list.sort((a, b) => new Date(a.date) - new Date(b.date));
      setHolidays(list);
    } catch (error) {
      pushToast({
        title: "Error fetching holidays",
        message:
          error.response?.data?.message || "Could not fetch holidays schedule.",
        intent: "error",
      });
    }
  };

  useEffect(() => {
    fetchHolidays();
  }, []);

  const todayStr = useMemo(() => {
    return toDateKeyIST(new Date().toISOString());
  }, []);

  const kpiStats = useMemo(() => {
    const total = holidays.length;
    const upcoming = holidays.filter((h) => {
      const hDate = toDateKeyIST(h.date);
      return hDate >= todayStr;
    });
    const past = holidays.filter((h) => {
      const hDate = toDateKeyIST(h.date);
      return hDate < todayStr;
    });

    const nextHoliday = upcoming[0] || null;

    return {
      total,
      upcomingCount: upcoming.length,
      pastCount: past.length,
      nextHoliday,
    };
  }, [holidays, todayStr]);

  const filteredHolidays = useMemo(() => {
    if (!searchTerm.trim()) return holidays;
    const lower = searchTerm.toLowerCase().trim();
    return holidays.filter(
      (h) =>
        (h.title || "").toLowerCase().includes(lower) ||
        toDateKeyIST(h.date).toLowerCase().includes(lower)
    );
  }, [holidays, searchTerm]);

  const formatDateDisplay = (dateString) => {
    if (!dateString) return "—";
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    return date.toLocaleDateString("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  const formatDayName = (dateString) => {
    if (!dateString) return "—";
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return "—";
    return date.toLocaleDateString("en-IN", {
      timeZone: "Asia/Kolkata",
      weekday: "long",
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="lg:col-span-3 space-y-6 max-w-7xl mx-auto"
    >
      {/* Back Button */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => setShowHolidaysReport(false)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-slate-700 font-semibold border border-slate-200 hover:bg-slate-50 transition shadow-2xs text-xs sm:text-sm cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 text-slate-500" />
          <span>Back to Attendance Check-In</span>
        </button>
      </div>

      {/* 1. Hero Header Banner */}
      <div className="bg-gradient-to-r from-sky-50/90 via-blue-50/40 to-white rounded-3xl p-6 border border-sky-100 shadow-xs relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-4 relative z-10">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#018ffc] to-[#005bb5] text-white flex items-center justify-center shadow-lg shadow-blue-500/30 shrink-0">
            <CalendarDays className="w-7 h-7" />
          </div>
          <div>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">
              Company Holiday Calendar
            </h2>
            <p className="text-sm text-slate-500 mt-0.5 font-normal">
              Official company non-working days, statutory holidays, and festive breaks
            </p>
          </div>
        </div>

        <div className="hidden lg:flex flex-col items-end relative z-10 text-right pr-2">
          <span className="text-xs font-bold text-slate-800 tracking-wide flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#018ffc]" />
            Official Time-Off Schedule
          </span>
          <span className="text-[11px] text-sky-600 font-medium">
            UDYVEXA Technologies
          </span>
        </div>
      </div>

      {/* 2. Four KPI Summary Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs relative overflow-hidden flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-slate-500">Total Holidays</p>
            <p className="text-2xl font-black text-slate-900">{kpiStats.total}</p>
            <p className="text-[11px] font-semibold text-sky-600">Annual list</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-sky-50 text-[#018ffc] flex items-center justify-center border border-sky-100 shadow-2xs">
            <Calendar className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs relative overflow-hidden flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-slate-500">Upcoming Holidays</p>
            <p className="text-2xl font-black text-slate-900">{kpiStats.upcomingCount}</p>
            <p className="text-[11px] font-semibold text-emerald-600">Scheduled ahead</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100 shadow-2xs">
            <Sun className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs relative overflow-hidden flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-slate-500">Past Holidays</p>
            <p className="text-2xl font-black text-slate-900">{kpiStats.pastCount}</p>
            <p className="text-[11px] font-semibold text-slate-500">Completed</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-600 flex items-center justify-center border border-slate-200 shadow-2xs">
            <History className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs relative overflow-hidden flex items-center justify-between">
          <div className="space-y-1 max-w-[170px]">
            <p className="text-xs font-semibold text-slate-500">Next Holiday</p>
            <p className="text-base font-black text-slate-900 truncate">
              {kpiStats.nextHoliday?.title || "None Scheduled"}
            </p>
            <p className="text-[11px] font-semibold text-amber-600 truncate">
              {kpiStats.nextHoliday ? formatDateDisplay(kpiStats.nextHoliday.date) : "All clear"}
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center border border-amber-100 shadow-2xs">
            <PartyPopper className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* 3. Search Toolbar */}
      <div className="bg-white rounded-2xl p-3 shadow-xs border border-slate-200/80 flex items-center justify-between">
        <div className="flex items-center bg-slate-50/70 px-3.5 py-2 rounded-xl border border-slate-200 w-full sm:w-80 shadow-2xs">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            type="text"
            placeholder="Search holiday observance..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="bg-transparent outline-none ml-2 text-xs sm:text-sm text-slate-700 font-medium w-full placeholder:text-slate-400"
          />
        </div>
        <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-3 py-1.5 rounded-full border border-slate-200/60 hidden sm:inline-block">
          {filteredHolidays.length} holidays
        </span>
      </div>

      {/* 4. Holiday Records Table */}
      <div className="bg-white rounded-3xl shadow-xs border border-slate-200/80 overflow-hidden">
        <div className="p-4 md:p-5 border-b border-slate-100 flex items-center justify-between bg-white">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-sky-50 text-[#018ffc] flex items-center justify-center shrink-0">
              <Calendar className="w-4 h-4" />
            </div>
            <h3 className="font-bold text-slate-900 text-base">
              Annual Observance List
            </h3>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="px-6 py-3.5">
                  <div className="flex items-center gap-1.5">
                    <Gift className="w-3.5 h-3.5" />
                    <span>Holiday Observance</span>
                  </div>
                </th>
                <th className="px-6 py-3.5">
                  <div className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>Date</span>
                  </div>
                </th>
                <th className="px-6 py-3.5">
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" />
                    <span>Day of Week</span>
                  </div>
                </th>
                <th className="px-6 py-3.5">
                  <span>Status</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredHolidays.length > 0 ? (
                filteredHolidays.map((holiday) => {
                  const hDateStr = (holiday.date || "").split("T")[0];
                  const isUpcoming = hDateStr >= todayStr;

                  return (
                    <tr
                      key={holiday._id || holiday.id}
                      className="border-b border-slate-100 hover:bg-sky-50/40 transition-colors"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-sky-50 to-blue-100 text-[#018ffc] border border-sky-200/60 flex items-center justify-center shrink-0 shadow-2xs">
                            <PartyPopper className="w-5 h-5 text-[#018ffc]" />
                          </div>
                          <div>
                            <p className="font-bold text-slate-900 text-sm">
                              {holiday.title}
                            </p>
                            <span className="text-[11px] text-slate-400 font-normal">
                              UDYVEXA Official Break
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-xs font-semibold text-slate-700">
                        {formatDateDisplay(holiday.date)}
                      </td>
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-medium text-xs">
                          {formatDayName(holiday.date)}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        {isUpcoming ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/80 shadow-2xs">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            Upcoming
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-600 border border-slate-200/80">
                            Completed
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="4" className="py-12 text-center text-slate-400">
                    <p className="font-bold text-slate-700 text-sm">No holidays found</p>
                    <p className="text-xs text-slate-400 mt-1">Check back later for company holiday announcements.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </motion.div>
  );
}

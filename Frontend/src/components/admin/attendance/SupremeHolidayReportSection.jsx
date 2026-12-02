import React, { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  CalendarDays,
  Calendar,
  Sparkles,
  Plus,
  Trash2,
  Search,
  Filter,
  Clock,
  PartyPopper,
  Gift,
  CheckCircle2,
  History,
  ChevronLeft,
  ChevronRight,
  Sun,
} from "lucide-react";
import axios from "../../../axiosConfig";
import { useToast } from "./Toast";
import IssueHolidayModal from "./IssueHolidayModal";
import DeleteHolidayModal from "./DeleteHolidayModal";
import { toDateKeyIST } from "./AttendanceCalendar";

const PAGE_SIZE = 10;

function getPaginationRange(currentPage, totalPages) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const leftSiblingIndex = Math.max(currentPage - 1, 1);
  const rightSiblingIndex = Math.min(currentPage + 1, totalPages);

  const shouldShowLeftDots = leftSiblingIndex > 2;
  const shouldShowRightDots = rightSiblingIndex < totalPages - 1;

  if (!shouldShowLeftDots && shouldShowRightDots) {
    const leftItemCount = 3 + 2;
    const leftRange = Array.from({ length: leftItemCount }, (_, i) => i + 1);
    return [...leftRange, "...", totalPages];
  }

  if (shouldShowLeftDots && !shouldShowRightDots) {
    const rightItemCount = 3 + 2;
    const rightRange = Array.from(
      { length: rightItemCount },
      (_, i) => totalPages - rightItemCount + i + 1
    );
    return [1, "...", ...rightRange];
  }

  if (shouldShowLeftDots && shouldShowRightDots) {
    const middleRange = [leftSiblingIndex, currentPage, rightSiblingIndex];
    return [1, "...", ...middleRange, "...", totalPages];
  }

  return Array.from({ length: totalPages }, (_, i) => i + 1);
}

export default function SupremeHolidayReportSection() {
  const [holidays, setHolidays] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [yearFilter, setYearFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [isIssueHolidayModalOpen, setIsIssueHolidayModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const { pushToast } = useToast();

  const fetchHolidays = async () => {
    setLoading(true);
    try {
      const res = await axios.get("/holidays");
      const list = res.data || [];
      // Sort holidays chronologically
      list.sort((a, b) => new Date(a.date) - new Date(b.date));
      setHolidays(list);
    } catch {
      pushToast({
        title: "Error fetching holidays",
        message: "Could not fetch company holidays schedule.",
        intent: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHolidays();
  }, []);

  const handleHolidayIssued = () => {
    setIsIssueHolidayModalOpen(false);
    fetchHolidays();
    window.dispatchEvent(new CustomEvent("holidayUpdated"));
  };

  const onDeleted = () => {
    pushToast({
      title: "Holiday Deleted",
      message: "The holiday entry was successfully removed.",
      intent: "success",
    });
    fetchHolidays();
    window.dispatchEvent(new CustomEvent("holidayUpdated"));
  };

  // KPI Calculations
  const todayStr = useMemo(() => toDateKeyIST(new Date().toISOString()), []);

  const kpiStats = useMemo(() => {
    const total = holidays.length;
    const upcoming = holidays.filter((h) => toDateKeyIST(h.date) >= todayStr);
    const past = holidays.filter((h) => toDateKeyIST(h.date) < todayStr);

    const nextHoliday = upcoming[0] || null;

    return {
      total,
      upcomingCount: upcoming.length,
      pastCount: past.length,
      nextHoliday,
    };
  }, [holidays, todayStr]);

  // Available Years (IST)
  const availableYears = useMemo(() => {
    const years = new Set();
    holidays.forEach((h) => {
      if (h.date) {
        const y = Number(toDateKeyIST(h.date).slice(0, 4));
        if (!isNaN(y) && y > 0) years.add(y);
      }
    });
    return Array.from(years).sort((a, b) => b - a);
  }, [holidays]);

  // Filtered Holidays
  const filteredHolidays = useMemo(() => {
    return holidays.filter((holiday) => {
      const searchLower = searchTerm.toLowerCase().trim();
      const title = (holiday.title || "").toLowerCase();
      const dateStr = toDateKeyIST(holiday.date).toLowerCase();

      const matchesSearch =
        !searchLower || title.includes(searchLower) || dateStr.includes(searchLower);

      let matchesYear = true;
      if (yearFilter !== "all" && holiday.date) {
        matchesYear = toDateKeyIST(holiday.date).slice(0, 4) === yearFilter;
      }

      return matchesSearch && matchesYear;
    });
  }, [holidays, searchTerm, yearFilter]);

  // Pagination
  const totalPages = Math.max(1, Math.ceil(filteredHolidays.length / PAGE_SIZE));
  const safeCurrentPage = Math.min(currentPage, totalPages);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedHolidays = useMemo(() => {
    const start = (safeCurrentPage - 1) * PAGE_SIZE;
    return filteredHolidays.slice(start, start + PAGE_SIZE);
  }, [filteredHolidays, safeCurrentPage]);

  const paginationRange = getPaginationRange(safeCurrentPage, totalPages);

  const handlePageChange = (page) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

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
    <div className="space-y-6">
      {/* 1. Hero Header Banner (Exact Image 2 layout) */}
      <div className="bg-gradient-to-r from-sky-50/90 via-blue-50/40 to-white rounded-3xl p-6 border border-sky-100 shadow-xs relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        {/* Subtle organic background wave */}
        <div className="absolute right-0 top-0 bottom-0 w-80 pointer-events-none opacity-25">
          <svg viewBox="0 0 200 100" className="w-full h-full text-[#018ffc]" fill="currentColor">
            <path d="M0,0 C80,90 120,10 200,80 L200,0 Z" />
          </svg>
        </div>

        <div className="flex items-center gap-4 relative z-10">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#018ffc] to-[#005bb5] text-white flex items-center justify-center shadow-lg shadow-blue-500/30 shrink-0">
            <CalendarDays className="w-7 h-7" />
          </div>
          <div>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">
              Corporate Holiday Calendar
            </h2>
            <p className="text-sm text-slate-500 mt-0.5 font-normal">
              Official company holidays, statutory public observances, and scheduled company breaks
            </p>
          </div>
        </div>

        <div className="hidden lg:flex flex-col items-end relative z-10 text-right pr-2">
          <span className="text-xs font-bold text-slate-800 tracking-wide flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#018ffc]" />
            Official Schedule & Compliance
          </span>
          <span className="text-[11px] text-sky-600 font-medium">
            UDYVEXA Technologies
          </span>
        </div>
      </div>

      {/* 2. Four KPI Summary Stat Cards (Exact Image 2 cards grid) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Holidays */}
        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs relative overflow-hidden flex items-center justify-between group hover:shadow-md transition-all">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-slate-500">Total Holidays</p>
            <p className="text-2xl font-black text-slate-900">{kpiStats.total}</p>
            <p className="text-[11px] font-semibold text-sky-600 flex items-center gap-0.5">
              <span>Annual</span>
              <span className="text-slate-400 font-normal">calendar list</span>
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-sky-50 text-[#018ffc] flex items-center justify-center shrink-0 border border-sky-100 shadow-2xs">
            <Calendar className="w-6 h-6" />
          </div>
          <div className="absolute -bottom-4 -right-4 w-16 h-16 rounded-full bg-sky-100/40 pointer-events-none" />
        </div>

        {/* Card 2: Upcoming Holidays */}
        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs relative overflow-hidden flex items-center justify-between group hover:shadow-md transition-all">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-slate-500">Upcoming Holidays</p>
            <p className="text-2xl font-black text-slate-900">{kpiStats.upcomingCount}</p>
            <p className="text-[11px] font-semibold text-emerald-600 flex items-center gap-0.5">
              <span>Scheduled ahead</span>
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-100 shadow-2xs">
            <Sun className="w-6 h-6" />
          </div>
          <div className="absolute -bottom-4 -right-4 w-16 h-16 rounded-full bg-emerald-100/40 pointer-events-none" />
        </div>

        {/* Card 3: Past Holidays */}
        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs relative overflow-hidden flex items-center justify-between group hover:shadow-md transition-all">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-slate-500">Past Holidays</p>
            <p className="text-2xl font-black text-slate-900">{kpiStats.pastCount}</p>
            <p className="text-[11px] font-semibold text-slate-500 flex items-center gap-0.5">
              <span>Completed</span>
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-600 flex items-center justify-center shrink-0 border border-slate-200 shadow-2xs">
            <History className="w-6 h-6" />
          </div>
          <div className="absolute -bottom-4 -right-4 w-16 h-16 rounded-full bg-slate-200/40 pointer-events-none" />
        </div>

        {/* Card 4: Next Holiday */}
        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs relative overflow-hidden flex items-center justify-between group hover:shadow-md transition-all">
          <div className="space-y-1 max-w-[170px]">
            <p className="text-xs font-semibold text-slate-500">Next Holiday</p>
            <p className="text-base font-black text-slate-900 truncate">
              {kpiStats.nextHoliday?.title || "None Scheduled"}
            </p>
            <p className="text-[11px] font-semibold text-amber-600 truncate">
              {kpiStats.nextHoliday ? formatDateDisplay(kpiStats.nextHoliday.date) : "All clear"}
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 border border-amber-100 shadow-2xs">
            <PartyPopper className="w-6 h-6" />
          </div>
          <div className="absolute -bottom-4 -right-4 w-16 h-16 rounded-full bg-amber-100/40 pointer-events-none" />
        </div>
      </div>

      {/* 3. Floating Filter & Action Toolbar (Image 2 style) */}
      <div className="bg-white rounded-2xl p-3 shadow-xs border border-slate-200/80 flex flex-col md:flex-row items-center justify-between gap-3 relative z-20">
        <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
          {/* Search Input */}
          <div className="flex items-center bg-slate-50/70 hover:bg-slate-50 px-3.5 py-2 rounded-xl border border-slate-200 w-full sm:w-72 transition-all shadow-2xs">
            <Search className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              type="text"
              placeholder="Search holidays by name..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-transparent outline-none ml-2 text-xs sm:text-sm text-slate-700 font-medium w-full placeholder:text-slate-400"
            />
          </div>

          {/* Year Filter Dropdown */}
          {availableYears.length > 0 && (
            <div className="flex items-center bg-slate-50/70 hover:bg-slate-50 px-3.5 py-2 rounded-xl border border-slate-200 w-full sm:w-auto transition-all shadow-2xs">
              <Filter className="w-4 h-4 text-slate-400 shrink-0" />
              <select
                value={yearFilter}
                onChange={(e) => {
                  setYearFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="bg-transparent outline-none ml-2 text-xs sm:text-sm text-slate-700 font-medium cursor-pointer"
              >
                <option value="all">All Years</option>
                {availableYears.map((y) => (
                  <option key={y} value={y.toString()}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Issue Holiday Action Button (Image 2 style) */}
        <div className="w-full md:w-auto flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => setIsIssueHolidayModalOpen(true)}
            className="w-full sm:w-auto px-5 py-2.5 bg-gradient-to-r from-[#018ffc] to-[#005bb5] hover:from-[#007fe0] hover:to-[#004ca3] text-white rounded-full font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-sm shadow-blue-500/25 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Issue Holiday</span>
          </button>
        </div>
      </div>

      {/* 4. Data Card & Records Table (Exact Image 2 layout) */}
      <div className="bg-white rounded-3xl shadow-xs border border-slate-200/80 overflow-hidden">
        {/* Table Header Bar */}
        <div className="p-4 md:p-5 border-b border-slate-100 flex items-center justify-between gap-3 bg-white">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-sky-50 text-[#018ffc] flex items-center justify-center shrink-0">
              <Calendar className="w-4 h-4" />
            </div>
            <h3 className="font-bold text-slate-900 text-base">
              Official Company Holidays
            </h3>
          </div>
          <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-3 py-1 rounded-full border border-slate-200/60">
            {filteredHolidays.length} {filteredHolidays.length === 1 ? "holiday" : "holidays"} listed
          </span>
        </div>

        {/* Table View */}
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
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Timeline</span>
                  </div>
                </th>
                <th className="px-6 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="5" className="px-6 py-12 text-center text-sm text-slate-500">
                    Loading holidays...
                  </td>
                </tr>
              ) : paginatedHolidays.length > 0 ? (
                paginatedHolidays.map((holiday) => {
                  const hDateStr = toDateKeyIST(holiday.date);
                  const isUpcoming = hDateStr >= todayStr;

                  return (
                    <tr
                      key={holiday._id || holiday.id}
                      className="border-b border-slate-100 hover:bg-sky-50/40 transition-colors group"
                    >
                      {/* Holiday Name */}
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-sky-50 to-blue-100 text-[#018ffc] border border-sky-200/60 flex items-center justify-center shrink-0 shadow-2xs">
                            <PartyPopper className="w-5 h-5 text-[#018ffc]" />
                          </div>
                          <div>
                            <p className="font-bold text-slate-900 text-sm group-hover:text-[#018ffc] transition-colors">
                              {holiday.title}
                            </p>
                            <span className="text-[11px] text-slate-400 font-normal">
                              UDYVEXA Official Break
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Date */}
                      <td className="px-6 py-4 text-xs font-semibold text-slate-700">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{formatDateDisplay(holiday.date)}</span>
                        </div>
                      </td>

                      {/* Day of Week */}
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-medium text-xs">
                          {formatDayName(holiday.date)}
                        </span>
                      </td>

                      {/* Timeline Status */}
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

                      {/* Action */}
                      <td className="px-6 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(holiday)}
                          title="Delete Holiday"
                          className="w-8 h-8 rounded-xl bg-slate-50 hover:bg-rose-50 text-slate-400 hover:text-rose-600 border border-slate-200/70 hover:border-rose-200 transition flex items-center justify-center cursor-pointer shadow-2xs inline-flex"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="5" className="py-16 text-center text-slate-400">
                    <div className="w-14 h-14 rounded-2xl bg-sky-50 text-[#018ffc] flex items-center justify-center mx-auto mb-3 shadow-2xs">
                      <CalendarDays className="w-7 h-7" />
                    </div>
                    <p className="font-bold text-slate-700 text-sm">
                      No Holidays Scheduled
                    </p>
                    <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto mb-4">
                      {searchTerm || yearFilter !== "all"
                        ? "No holidays match your current filter criteria."
                        : "No official company holidays have been added to the calendar yet."}
                    </p>
                    <button
                      type="button"
                      onClick={() => setIsIssueHolidayModalOpen(true)}
                      className="px-4 py-2 bg-gradient-to-r from-[#018ffc] to-[#005bb5] text-white rounded-full font-bold text-xs shadow-xs hover:shadow-md transition cursor-pointer"
                    >
                      + Issue First Holiday
                    </button>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* 5. Pagination Bar (Exact Image 2 layout) */}
        <div className="p-4 sm:p-5 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4 bg-white">
          <p className="text-xs text-slate-500 font-medium">
            Showing{" "}
            <span className="font-bold text-slate-700">
              {filteredHolidays.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1}
            </span>{" "}
            to{" "}
            <span className="font-bold text-slate-700">
              {Math.min(currentPage * PAGE_SIZE, filteredHolidays.length)}
            </span>{" "}
            of{" "}
            <span className="font-bold text-slate-700">{filteredHolidays.length}</span>{" "}
            holidays
          </p>

          <div className="flex items-center gap-2">
            {/* Previous Button */}
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => handlePageChange(currentPage - 1)}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs sm:text-sm font-medium rounded-full border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer shadow-2xs"
            >
              <ChevronLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Previous</span>
            </button>

            {/* Page Number Pills */}
            <div className="flex items-center gap-1">
              {paginationRange.map((pageNumber, idx) => {
                if (pageNumber === "...") {
                  return (
                    <span
                      key={`dots-${idx}`}
                      className="px-2 text-slate-400 text-xs font-bold"
                    >
                      ...
                    </span>
                  );
                }

                const isCurrent = pageNumber === currentPage;
                return (
                  <button
                    key={`page-${pageNumber}`}
                    type="button"
                    onClick={() => handlePageChange(pageNumber)}
                    className={`w-8 h-8 text-xs sm:text-sm font-bold rounded-full transition cursor-pointer flex items-center justify-center ${
                      isCurrent
                        ? "bg-[#018ffc] text-white shadow-xs"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    }`}
                  >
                    {pageNumber}
                  </button>
                );
              })}
            </div>

            {/* Next Button */}
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => handlePageChange(currentPage + 1)}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs sm:text-sm font-medium rounded-full border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer shadow-2xs"
            >
              <span className="hidden sm:inline">Next</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Modals */}
      <IssueHolidayModal
        isOpen={isIssueHolidayModalOpen}
        onClose={() => setIsIssueHolidayModalOpen(false)}
        onHolidayIssued={handleHolidayIssued}
      />
      {deleteTarget && (
        <DeleteHolidayModal
          holiday={deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onDeleted={onDeleted}
        />
      )}
    </div>
  );
}

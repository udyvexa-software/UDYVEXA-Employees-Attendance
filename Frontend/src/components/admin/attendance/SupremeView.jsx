import React, { useState, useMemo, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  FileDown,
  Users,
  CheckCircle2,
  Clock,
  XCircle,
  CalendarDays,
  Sparkles,
  Building2,
  Home,
  Loader2,
} from "lucide-react";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";

const toLocalISODate = (date) => {
  if (!(date instanceof Date) || isNaN(date.getTime())) return "";
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

import StatusBadge from "./StatusBadge";
import { safeDate } from "./normalizeTimestamp";
import DailyLogRow from "./DailyLogRow";
import SearchableDropdown from "./SearchableDropdown";
import exportFullExcel from "./exportExcel";
import { TableSkeleton } from "../layout/SkeletonLoader";
import RefreshingIndicator from "../layout/RefreshingIndicator";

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

export default function SupremeView({
  staffList = [],
  report = { logs: [], meta: {}, summary: {} },
  fetchReport,
  pendingLeavesCount = 0,
  leaves = [],
  loading = false,
  refreshing = false,
}) {
  const [selected, setSelected] = useState("all");
  const [fromDate, setFromDate] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [toDate, setToDate] = useState(() => new Date());
  const [workModeFilter, setWorkModeFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [exporting, setExporting] = useState(false);

  const fromDateStr = toLocalISODate(fromDate);
  const toDateStr = toLocalISODate(toDate);

  useEffect(() => {
    if (
      staffList &&
      staffList.length > 0 &&
      (!selected ||
        (selected !== "all" && !staffList.some((s) => (s._id || s.id) === selected)))
    ) {
      setSelected("all");
      setCurrentPage(1);
    }
  }, [staffList, selected]);

  // Fetch report with page and 10 records per page limit
  useEffect(() => {
    if (fromDateStr && toDateStr && fromDateStr <= toDateStr) {
      fetchReport(
        selected === "all" ? "" : selected,
        { fromDate: fromDateStr, toDate: toDateStr },
        currentPage,
        10,
        workModeFilter
      );
    }
  }, [selected, fromDateStr, toDateStr, currentPage, workModeFilter, fetchReport]);

  const handleStaffChange = (option) => {
    const val = option ? option.value : "all";
    setSelected(val);
    setCurrentPage(1);
  };

  const handleFromDateChange = (date) => {
    if (!date) return;
    setFromDate(date);
    if (toDate && date > toDate) {
      setToDate(date);
    }
    setCurrentPage(1);
  };

  const handleToDateChange = (date) => {
    if (!date) return;
    setToDate(date);
    if (fromDate && date < fromDate) {
      setFromDate(date);
    }
    setCurrentPage(1);
  };

  const totalRecords = report.meta?.total || 0;
  const pageSize = report.meta?.pageSize || 10;
  const totalPages = Math.max(
    1,
    report.meta?.totalPages || Math.ceil(totalRecords / pageSize) || 1
  );

  const handlePageChange = (newPage) => {
    if (newPage < 1 || newPage > totalPages || newPage === currentPage) return;
    setCurrentPage(newPage);
  };

  const startRecord = totalRecords === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endRecord = Math.min(currentPage * pageSize, totalRecords);

  const paginationRange = useMemo(() => {
    return getPaginationRange(currentPage, totalPages);
  }, [currentPage, totalPages]);

  // Sort logs by date descending, then clock-in time descending
  const sortedLogs = useMemo(() => {
    if (!report.logs) return [];
    return [...report.logs].sort((a, b) => {
      if (a.date !== b.date) {
        return (b.date || "").localeCompare(a.date || "");
      }
      const aIn = a.logs?.find((l) => l.type === "IN");
      const bIn = b.logs?.find((l) => l.type === "IN");
      const aTime = aIn ? safeDate(aIn.timestamp)?.getTime() || 0 : 0;
      const bTime = bIn ? safeDate(bIn.timestamp)?.getTime() || 0 : 0;
      return bTime - aTime;
    });
  }, [report.logs]);

  // Calculate live stats for the 4 KPI cards from full-month summary + logs
  const kpiStats = useMemo(() => {
    const logsList = report.logs || [];
    const summary = report.summary || {};

    let pagePresent = 0;
    let pageLeave = 0;
    let pageAbsentOrLate = 0;

    logsList.forEach((log) => {
      const status = String(log.status || "").toLowerCase();
      const flags = Array.isArray(log.flags) ? log.flags : [];
      if (status.includes("leave") || flags.includes("Leave")) {
        pageLeave++;
      } else if (status.includes("absent")) {
        pageAbsentOrLate++;
      } else {
        pagePresent++;
        if (flags.includes("Late")) pageAbsentOrLate++;
      }
    });

    const hasSummary = typeof summary.presentCount === "number";
    const presentToday = hasSummary ? summary.presentCount : pagePresent;
    const leaveFromSummary = typeof summary.leaveCount === "number" ? summary.leaveCount : pageLeave;
    const approvedLeavesCount = Array.isArray(leaves)
      ? leaves.filter((l) => l.status === "approved").length
      : 0;
    const onLeaveCount = leaveFromSummary || pendingLeavesCount || approvedLeavesCount;
    const absentCount =
      typeof summary.absentCount === "number"
        ? summary.absentCount + (summary.lateCount || 0)
        : pageAbsentOrLate;

    return {
      totalStaff: staffList.length || 0,
      totalRecordsCount: totalRecords || logsList.length,
      presentToday,
      onLeaveCount,
      absentCount,
      wfoCount: summary.wfoCount || 0,
      wfhCount: summary.wfhCount || 0,
      todayWfoCount: summary.todayWfoCount || 0,
      todayWfhCount: summary.todayWfhCount || 0,
    };
  }, [report.logs, report.summary, totalRecords, staffList, pendingLeavesCount, leaves]);

  const options = useMemo(() => {
    const seen = new Set();
    const list = [{ value: "all", label: "All Staff" }];
    (staffList || []).forEach((s) => {
      const id = String(s._id || s.id || "").trim();
      if (id && !seen.has(id)) {
        seen.add(id);
        list.push({
          value: id,
          label: s.name || s.email || "Staff Member",
          role: s.role,
          email: s.email,
        });
      }
    });
    return list;
  }, [staffList]);

  const selectedOption = useMemo(() => {
    return (
      options.find((o) => o.value === selected) || {
        value: "all",
        label: "All Staff",
      }
    );
  }, [options, selected]);

  const handleExport = async () => {
    if (!fromDateStr || !toDateStr) {
      alert("Please select both From Date and To Date");
      return;
    }
    if (fromDateStr > toDateStr) {
      alert("From Date cannot be after To Date");
      return;
    }
    if (exporting) return;

    try {
      setExporting(true);
      await exportFullExcel({
        fromDate: fromDateStr,
        toDate: toDateStr,
        staffList,
        selected,
        selectedOption,
        workMode: workModeFilter,
      });
    } catch (err) {
      console.error("Export failed:", err);
      alert(err?.response?.data?.message || "Export failed");
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* 1. Hero Header Banner */}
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
                <div className="flex items-center gap-3">
                  <h2 className="text-2xl font-black text-slate-900 tracking-tight">
                    Attendance Reports
                  </h2>
                  <RefreshingIndicator refreshing={refreshing} />
                </div>
                <p className="text-sm text-slate-500 mt-0.5 font-normal">
                  Track and monitor employee and engineering workforce attendance effortlessly
                </p>
              </div>
            </div>

            <div className="hidden lg:flex flex-col items-end relative z-10 text-right pr-2">
              <span className="text-xs font-bold text-slate-800 tracking-wide flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#018ffc]" />
                Smarter Operations. Brighter Future.
              </span>
              <span className="text-[11px] text-sky-600 font-medium">
                UDYVEXA Technologies
              </span>
            </div>
          </div>

          {/* 3. Four KPI Summary Stat Cards (Exact Image 2 cards grid) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Card 1: Total Records */}
            <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs relative overflow-hidden flex items-center justify-between group hover:shadow-md transition-all">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-slate-500">Total Records</p>
                <p className="text-2xl font-black text-slate-900">{kpiStats.totalRecordsCount}</p>
                <p className="text-[11px] font-semibold text-emerald-600 flex items-center gap-0.5">
                  <span>↑ 5%</span>
                  <span className="text-slate-400 font-normal">active pool</span>
                </p>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-sky-50 text-[#018ffc] flex items-center justify-center shrink-0 border border-sky-100 shadow-2xs">
                <Users className="w-6 h-6" />
              </div>
              <div className="absolute -bottom-4 -right-4 w-16 h-16 rounded-full bg-sky-100/40 pointer-events-none" />
            </div>

            {/* Card 2: Present Today */}
            <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs relative overflow-hidden flex items-center justify-between group hover:shadow-md transition-all">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-slate-500">Present Logs</p>
                <p className="text-2xl font-black text-slate-900">{kpiStats.presentToday}</p>
                <p className="text-[11px] font-semibold text-emerald-600 flex items-center gap-1.5">
                  <span>{kpiStats.wfoCount} WFO</span>
                  <span className="text-slate-300">•</span>
                  <span className="text-purple-600">{kpiStats.wfhCount} WFH</span>
                </p>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-100 shadow-2xs">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div className="absolute -bottom-4 -right-4 w-16 h-16 rounded-full bg-emerald-100/40 pointer-events-none" />
            </div>

            {/* Card 3: On Leave */}
            <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs relative overflow-hidden flex items-center justify-between group hover:shadow-md transition-all">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-slate-500">On Leave</p>
                <p className="text-2xl font-black text-slate-900">{kpiStats.onLeaveCount}</p>
                <p className="text-[11px] font-semibold text-amber-600 flex items-center gap-0.5">
                  <span>↓ 1%</span>
                  <span className="text-slate-400 font-normal">active leaves</span>
                </p>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 border border-amber-100 shadow-2xs">
                <Clock className="w-6 h-6" />
              </div>
              <div className="absolute -bottom-4 -right-4 w-16 h-16 rounded-full bg-amber-100/40 pointer-events-none" />
            </div>

            {/* Card 4: Absent / Late */}
            <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs relative overflow-hidden flex items-center justify-between group hover:shadow-md transition-all">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-slate-500">Late / Absent</p>
                <p className="text-2xl font-black text-slate-900">{kpiStats.absentCount}</p>
                <p className="text-[11px] font-semibold text-rose-500 flex items-center gap-0.5">
                  <span>↓ 1%</span>
                  <span className="text-slate-400 font-normal">anomalies</span>
                </p>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0 border border-purple-100 shadow-2xs">
                <XCircle className="w-6 h-6" />
              </div>
              <div className="absolute -bottom-4 -right-4 w-16 h-16 rounded-full bg-purple-100/40 pointer-events-none" />
            </div>
          </div>

          {/* 4. Floating Filter Toolbar (Image 2 style) */}
          <div className="bg-white rounded-2xl p-3 shadow-xs border border-slate-200/80 flex flex-col md:flex-row items-center justify-between gap-3 relative z-20">
            <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
              {/* Staff Dropdown */}
              <div className="w-full sm:w-64 relative z-30">
                <SearchableDropdown
                  value={selectedOption}
                  onChange={handleStaffChange}
                  options={options}
                  placeholder="All Staff"
                />
              </div>

              {/* From Date - To Date Picker Pills (DD/MM/YYYY) */}
              <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 w-full sm:w-auto">
                <div className="flex items-center bg-slate-50/70 hover:bg-slate-50 px-3 py-2 rounded-xl border border-slate-200 w-full sm:w-[155px] transition-all shadow-2xs relative z-40">
                  <Calendar className="w-4 h-4 text-slate-400 shrink-0 mr-2" />
                  <DatePicker
                    selected={fromDate}
                    onChange={handleFromDateChange}
                    selectsStart
                    startDate={fromDate}
                    endDate={toDate}
                    maxDate={toDate || undefined}
                    dateFormat="dd/MM/yyyy"
                    placeholderText="From DD/MM/YYYY"
                    popperClassName="!z-50"
                    className="bg-transparent outline-none text-xs sm:text-sm text-slate-700 font-medium cursor-pointer w-full"
                  />
                </div>
                <span className="hidden sm:inline text-xs font-semibold text-slate-400">to</span>
                <div className="flex items-center bg-slate-50/70 hover:bg-slate-50 px-3 py-2 rounded-xl border border-slate-200 w-full sm:w-[155px] transition-all shadow-2xs relative z-30">
                  <Calendar className="w-4 h-4 text-slate-400 shrink-0 mr-2" />
                  <DatePicker
                    selected={toDate}
                    onChange={handleToDateChange}
                    selectsEnd
                    startDate={fromDate}
                    endDate={toDate}
                    minDate={fromDate || undefined}
                    dateFormat="dd/MM/yyyy"
                    placeholderText="To DD/MM/YYYY"
                    popperClassName="!z-50"
                    className="bg-transparent outline-none text-xs sm:text-sm text-slate-700 font-medium cursor-pointer w-full"
                  />
                </div>
              </div>

              {/* Work Mode Filter */}
              <div className="flex items-center bg-slate-50/70 hover:bg-slate-50 px-3.5 py-2 rounded-xl border border-slate-200 w-full sm:w-auto transition-all shadow-2xs">
                {workModeFilter === "WFH" ? (
                  <Home className="w-4 h-4 text-purple-600 shrink-0" />
                ) : (
                  <Building2 className="w-4 h-4 text-emerald-600 shrink-0" />
                )}
                <select
                  value={workModeFilter}
                  onChange={(e) => {
                    setWorkModeFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  aria-label="Filter by work mode"
                  className="bg-transparent outline-none ml-2 text-xs sm:text-sm text-slate-700 font-medium cursor-pointer"
                >
                  <option value="all">All Work Modes</option>
                  <option value="WFO">Work from Office (WFO)</option>
                  <option value="WFH">Work from Home (WFH)</option>
                </select>
              </div>
            </div>

            {/* Export Full Action Pill (Image 2 style) */}
            <div className="w-full md:w-auto flex justify-end">
              <button
                type="button"
                onClick={handleExport}
                disabled={exporting}
                className="w-full sm:w-auto px-5 py-2.5 bg-gradient-to-r from-[#018ffc] to-[#005bb5] hover:from-[#007fe0] hover:to-[#004ca3] text-white rounded-full font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-sm shadow-blue-500/25 transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {exporting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <FileDown className="w-4 h-4" />
                )}
                <span>{exporting ? "Exporting..." : "Export Full"}</span>
              </button>
            </div>
          </div>

          {/* 5. Data Card & Records Table (Exact Image 2 layout) */}
          <div className="bg-white rounded-3xl shadow-xs border border-slate-200/80 overflow-hidden">
            {/* Table Header Bar */}
            <div className="p-4 md:p-5 border-b border-slate-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-white">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-sky-50 text-[#018ffc] flex items-center justify-center shrink-0">
                  <CalendarDays className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-slate-900 text-base">
                  Attendance Records
                </h3>
              </div>
              <div className="flex items-center gap-2 text-xs font-semibold">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                  <Building2 className="w-3.5 h-3.5" />
                  <span>Today Office: {kpiStats.todayWfoCount}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-50 text-purple-700 border border-purple-200/80">
                  <Home className="w-3.5 h-3.5" />
                  <span>Today WFH: {kpiStats.todayWfhCount}</span>
                </span>
              </div>
            </div>

            {/* Table or Calendar View */}
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-sky-50/60 text-slate-600 border-b border-slate-100">
                  <tr>
                    {selected === "all" && (
                      <th className="p-4 text-left font-semibold text-xs uppercase tracking-wider">Name</th>
                    )}
                    <th className="p-4 text-left font-semibold text-xs uppercase tracking-wider">Date</th>
                    <th className="p-4 text-left font-semibold text-xs uppercase tracking-wider">Status</th>
                    <th className="p-4 text-left font-semibold text-xs uppercase tracking-wider">Work Mode</th>
                    <th className="p-4 text-left font-semibold text-xs uppercase tracking-wider">Clock In</th>
                    <th className="p-4 text-left font-semibold text-xs uppercase tracking-wider">Clock Out</th>
                    <th className="p-4 text-left font-semibold text-xs uppercase tracking-wider">Total Hours</th>
                    <th className="p-4 text-right font-semibold text-xs uppercase tracking-wider">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <AnimatePresence>
                    {loading && sortedLogs.length === 0 ? (
                      <tr>
                        <td colSpan={selected === "all" ? 8 : 7} className="p-6">
                          <TableSkeleton
                            columns={selected === "all" ? 8 : 7}
                            rows={5}
                            showHeader={false}
                          />
                        </td>
                      </tr>
                    ) : sortedLogs.length > 0 ? (
                      sortedLogs.map((r, index) => (
                        <DailyLogRow
                          key={`${r.date}-${r.adminId?._id || index}`}
                          dailyLog={r}
                          isAllStaff={selected === "all"}
                          staffList={staffList}
                        />
                      ))
                    ) : (
                      <tr>
                        <td
                          colSpan={selected === "all" ? 8 : 7}
                          className="p-12 text-center text-slate-400"
                        >
                          <CalendarDays className="w-10 h-10 mx-auto mb-2 opacity-30 text-slate-400" />
                          <p className="text-sm font-semibold text-slate-600">No records found for this selection</p>
                          <p className="text-xs text-slate-400 mt-1">Try selecting a different staff member or month</p>
                        </td>
                      </tr>
                    )}
                  </AnimatePresence>
                </tbody>
              </table>
            </div>

            {/* Table Footer: Record count and Circular pill pagination */}
            <div className="p-4 border-t border-slate-100 bg-white flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="text-xs sm:text-sm text-slate-500 font-medium order-2 sm:order-1 text-center sm:text-left">
                {totalRecords > 0 ? (
                  <>
                    Showing <span className="font-semibold text-slate-800">{startRecord}</span>–
                    <span className="font-semibold text-slate-800">{endRecord}</span> of{" "}
                    <span className="font-semibold text-slate-800">{totalRecords}</span> records
                  </>
                ) : (
                  "Showing 0 records"
                )}
              </div>

              {/* Navigation Controls */}
              <div className="flex items-center gap-1 sm:gap-1.5 order-1 sm:order-2 flex-wrap justify-center">
                {/* Previous Button */}
                <button
                  type="button"
                  disabled={currentPage <= 1 || loading}
                  onClick={() => handlePageChange(currentPage - 1)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs sm:text-sm font-medium rounded-full border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer shadow-2xs"
                  aria-label="Previous Page"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span className="hidden sm:inline">Previous</span>
                </button>

                {/* Page Numbers */}
                <div className="flex items-center gap-1">
                  {paginationRange.map((pageNumber, idx) => {
                    if (pageNumber === "...") {
                      return (
                        <span
                          key={`ellipsis-${idx}`}
                          className="w-8 h-8 flex items-center justify-center text-xs text-slate-400 select-none"
                        >
                          …
                        </span>
                      );
                    }

                    const isCurrent = pageNumber === currentPage;
                    return (
                      <button
                        key={`page-${pageNumber}`}
                        type="button"
                        onClick={() => handlePageChange(pageNumber)}
                        disabled={loading}
                        aria-current={isCurrent ? "page" : undefined}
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
                  disabled={currentPage >= totalPages || loading}
                  onClick={() => handlePageChange(currentPage + 1)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs sm:text-sm font-medium rounded-full border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer shadow-2xs"
                  aria-label="Next Page"
                >
                  <span className="hidden sm:inline">Next</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
    </div>
  );
}

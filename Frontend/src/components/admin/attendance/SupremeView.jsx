import React, { useState, useMemo, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Calendar, ChevronLeft, ChevronRight, FileDown } from "lucide-react";

import StatusBadge from "./StatusBadge";
import { safeDate } from "./normalizeTimestamp";
import SupremeLeavesReportSection from "./SupremeLeavesReportSection";
import SupremeHolidayReportSection from "./SupremeHolidayReportSection";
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
  fetchAllLeaves,
  loading = false,
  refreshing = false,
}) {
  const [selected, setSelected] = useState("all");
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  });
  const [currentPage, setCurrentPage] = useState(1);
  const [activeTab, setActiveTab] = useState("attendance");

  useEffect(() => {
    if (
      activeTab === "attendance" &&
      staffList &&
      staffList.length > 0 &&
      (!selected ||
        (selected !== "all" && !staffList.some((s) => (s._id || s.id) === selected)))
    ) {
      setSelected("all");
      setCurrentPage(1);
    }
  }, [staffList, selected, activeTab]);

  // Fetch report with page and 10 records per page limit
  useEffect(() => {
    if (activeTab === "attendance" && month) {
      fetchReport(selected === "all" ? "" : selected, month, currentPage, 10);
    }
  }, [selected, month, currentPage, activeTab, fetchReport]);

  const handleStaffChange = (option) => {
    const val = option ? option.value : "all";
    setSelected(val);
    setCurrentPage(1);
  };

  const handleMonthChange = (e) => {
    setMonth(e.target.value);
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

  // Sort logs by date descending (newest date first), then by clock-in time descending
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
    if (!month) {
      alert("Select month first");
      return;
    }

    try {
      await exportFullExcel({
        month,
        staffList,
        selected,
        selectedOption,
      });
    } catch (err) {
      console.error("Export failed:", err);
      alert("Export failed");
    }
  };

  return (
    <div className="space-y-6">
      {/* Tabs */}
      <div className="bg-white rounded-2xl p-2 shadow-sm border flex gap-2 mb-6 overflow-x-auto no-scrollbar whitespace-nowrap justify-start max-w-full">
        <button
          onClick={() => setActiveTab("attendance")}
          className={`py-2 px-4 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
            activeTab === "attendance"
              ? "bg-indigo-600 text-white"
              : "text-gray-700 hover:bg-gray-100"
          }`}
        >
          Attendance Report
        </button>

        <button
          onClick={() => setActiveTab("leaves")}
          className={`relative py-2 px-4 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
            activeTab === "leaves"
              ? "bg-indigo-600 text-white"
              : "text-gray-700 hover:bg-gray-100"
          }`}
        >
          Leaves Report
          {pendingLeavesCount > 0 && (
            <span className="absolute -top-1 -right-1 bg-red-600 text-white text-xs rounded-full px-2">
              {pendingLeavesCount}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab("holidays")}
          className={`py-2 px-4 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
            activeTab === "holidays"
              ? "bg-indigo-600 text-white"
              : "text-gray-700 hover:bg-gray-100"
          }`}
        >
          Holiday Report
        </button>
      </div>

      {activeTab === "attendance" && (
        <>
          {/* Controls */}
          <div className="bg-white rounded-2xl p-5 shadow-sm border relative z-20 overflow-visible">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-3">
                  <h3 className="text-xl font-bold text-slate-800">
                    Attendance Reports
                  </h3>
                  <RefreshingIndicator refreshing={refreshing} />
                </div>
                <p className="text-sm text-slate-500 mt-1">
                  Search staff and review monthly attendance.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto ml-auto">
                <div className="w-full sm:w-64 relative z-30">
                  <SearchableDropdown
                    value={selectedOption}
                    onChange={handleStaffChange}
                    options={options}
                    placeholder="All Staff"
                  />
                </div>

                <div className="flex items-center bg-white px-3 py-2 rounded-lg border w-full sm:w-auto">
                  <Calendar className="w-4 h-4 text-slate-400" />
                  <input
                    type="month"
                    value={month}
                    onChange={handleMonthChange}
                    className="bg-transparent outline-none ml-2 text-sm w-full cursor-pointer"
                  />
                </div>

                <button
                  onClick={handleExport}
                  className="px-4 py-3 bg-indigo-600 text-white rounded-lg flex items-center gap-2 hover:bg-indigo-700 transition-all cursor-pointer shrink-0"
                >
                  <FileDown className="w-4 h-4" />
                  <span>Export Full</span>
                </button>
              </div>
            </div>
          </div>

          {/* Table */}
          <div className="bg-white rounded-2xl shadow-sm border overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    {selected === "all" && (
                      <th className="p-4 text-left font-semibold">Name</th>
                    )}
                    <th className="p-4 text-left font-semibold">Date</th>
                    <th className="p-4 text-left font-semibold">Status</th>
                    <th className="p-4 text-left font-semibold">Clock In</th>
                    <th className="p-4 text-left font-semibold">Clock Out</th>
                    <th className="p-4 text-left font-semibold">Total Hours</th>
                    <th className="p-4 text-right font-semibold">Details</th>
                  </tr>
                </thead>
                <tbody>
                  <AnimatePresence>
                    {loading && sortedLogs.length === 0 ? (
                      <tr>
                        <td colSpan={selected === "all" ? 7 : 6} className="p-6">
                          <TableSkeleton
                            columns={selected === "all" ? 7 : 6}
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
                          colSpan={selected === "all" ? 7 : 6}
                          className="p-8 text-center text-slate-500"
                        >
                          No records for this selection.
                        </td>
                      </tr>
                    )}
                  </AnimatePresence>
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            <div className="p-4 border-t border-slate-200 bg-white flex flex-col sm:flex-row items-center justify-between gap-4">
              {/* Record Count */}
              <div className="text-xs sm:text-sm text-slate-500 font-medium order-2 sm:order-1 text-center sm:text-left">
                {totalRecords > 0 ? (
                  <>
                    Showing <span className="font-semibold text-slate-700">{startRecord}</span>–
                    <span className="font-semibold text-slate-700">{endRecord}</span> of{" "}
                    <span className="font-semibold text-slate-700">{totalRecords}</span> records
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
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs sm:text-sm font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-white transition cursor-pointer shadow-2xs"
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
                        className={`w-8 h-8 sm:w-9 sm:h-9 text-xs sm:text-sm font-semibold rounded-lg transition cursor-pointer flex items-center justify-center ${
                          isCurrent
                            ? "bg-indigo-600 text-white shadow-xs"
                            : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-transparent"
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
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs sm:text-sm font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-white transition cursor-pointer shadow-2xs"
                  aria-label="Next Page"
                >
                  <span className="hidden sm:inline">Next</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {activeTab === "leaves" && (
        <SupremeLeavesReportSection
          leaves={leaves}
          fetchAllLeaves={fetchAllLeaves}
        />
      )}

      {activeTab === "holidays" && <SupremeHolidayReportSection />}
    </div>
  );
}

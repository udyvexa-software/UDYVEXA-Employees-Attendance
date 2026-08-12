import React, { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Select from "react-select";
import { Calendar, ChevronLeft, ChevronRight, FileDown } from "lucide-react";

import StatusBadge from "./StatusBadge";
import { safeDate } from "./normalizeTimestamp";
import SupremeLeavesReportSection from "./SupremeLeavesReportSection";
import SupremeHolidayReportSection from "./SupremeHolidayReportSection";
import DailyLogRow from "./DailyLogRow";
import exportFullExcel from "./exportExcel";
import { TableSkeleton } from "../layout/SkeletonLoader";
import RefreshingIndicator from "../layout/RefreshingIndicator";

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
  const [activeTab, setActiveTab] = useState("attendance");

  React.useEffect(() => {
    if (
      activeTab === "attendance" &&
      staffList &&
      staffList.length > 0 &&
      (!selected ||
        (selected !== "all" && !staffList.some((s) => s._id === selected)))
    ) {
      setSelected("all");
    }
  }, [staffList, selected, activeTab]);

  React.useEffect(() => {
    if (activeTab === "attendance" && month) {
      fetchReport(selected === "all" ? "" : selected, month, 1);
    }
  }, [selected, month, activeTab]);

  const handlePageChange = (newPage) => {
    if (activeTab === "attendance" && month) {
      fetchReport(selected === "all" ? "" : selected, month, newPage);
    }
  };

  const sortedLogs = useMemo(() => {
    if (!report.logs) return [];
    if (selected !== "all") return report.logs;

    return [...report.logs].sort((a, b) => {
      const aIn = a.logs?.find((l) => l.type === "IN");
      const bIn = b.logs?.find((l) => l.type === "IN");
      const aTime = aIn ? safeDate(aIn.timestamp)?.getTime() || 0 : 0;
      const bTime = bIn ? safeDate(bIn.timestamp)?.getTime() || 0 : 0;
      return bTime - aTime;
    });
  }, [report.logs, selected]);

  const options = [
    { value: "all", label: "All Staff" },
    ...staffList.map((s) => ({
      value: s._id,
      label: s.name || s.email,
    })),
  ];

  const selectedOption = options.find((o) => o.value === selected);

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
          className={`py-2 px-4 rounded-xl text-sm font-semibold transition-colors ${
            activeTab === "attendance" ?
              "bg-indigo-600 text-white"
            : "text-gray-700 hover:bg-gray-100"
          }`}
        >
          Attendance Report
        </button>

        <button
          onClick={() => setActiveTab("leaves")}
          className={`relative py-2 px-4 rounded-xl text-sm font-semibold transition-colors ${
            activeTab === "leaves" ?
              "bg-indigo-600 text-white"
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
          className={`py-2 px-4 rounded-xl text-sm font-semibold transition-colors ${
            activeTab === "holidays" ?
              "bg-indigo-600 text-white"
            : "text-gray-700 hover:bg-gray-100"
          }`}
        >
          Holiday Report
        </button>
      </div>

      {activeTab === "attendance" && (
        <>
          {/* Controls */}
          <div className="bg-white rounded-2xl p-5 shadow-sm border">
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
                <div className="w-full sm:w-60">
                  <Select
                    value={selectedOption}
                    onChange={(option) =>
                      setSelected(option ? option.value : "all")
                    }
                    options={options}
                    isSearchable={true}
                    placeholder="Select Staff"
                  />
                </div>

                <div className="flex items-center bg-white px-3 py-2 rounded-lg border w-full sm:w-auto">
                  <Calendar className="w-4 h-4 text-slate-400" />
                  <input
                    type="month"
                    value={month}
                    onChange={(e) => setMonth(e.target.value)}
                    className="bg-transparent outline-none ml-2 text-sm w-full"
                  />
                </div>

                <button
                  onClick={handleExport}
                  className="px-4 py-3 bg-indigo-600 text-white rounded-lg flex items-center gap-2 hover:bg-indigo-700 transition-all"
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
                          <TableSkeleton columns={selected === "all" ? 7 : 6} rows={5} showHeader={false} />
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

            <div className="p-4 border-t border-slate-200 flex items-center justify-between">
              <div className="text-sm text-slate-500">
                Page {report.meta?.page || 1} of {report.meta?.totalPages || 1}
              </div>
              <div className="flex gap-2 items-center">
                <button
                  disabled={(report.meta?.page || 1) <= 1}
                  onClick={() => handlePageChange((report.meta?.page || 1) - 1)}
                  className="p-2 rounded-md bg-slate-100 hover:bg-slate-200 disabled:opacity-50"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  disabled={!report.meta?.hasNextPage}
                  onClick={() => handlePageChange((report.meta?.page || 1) + 1)}
                  className="p-2 rounded-md bg-slate-100 hover:bg-slate-200 disabled:opacity-50"
                >
                  <ChevronRight className="w-5 h-5" />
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

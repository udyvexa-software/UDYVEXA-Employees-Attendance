import React, { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Select from "react-select";
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Clock,
  AlertTriangle,
  Coffee,
  FileDown,
} from "lucide-react";
import StatusBadge from "./StatusBadge";
import { safeDate } from "./normalizeTimestamp";
import { utils, writeFile } from "xlsx";
import SupremeLeavesReportSection from "./SupremeLeavesReportSection"; // New Import
import SupremeHolidayReportSection from "./SupremeHolidayReportSection"; // New Import

/**
 * @description A helper function to process logs for display or export.
 *              Relies on backend-provided flags for authoritative status.
 */
const calculateSummary = (dailyLog) => {
  const { logs, flags } = dailyLog;

  if (!logs || logs.length === 0) {
    return { status: "Absent", clockIn: null, clockOut: null, totalHours: 0 };
  }

  // Backend flags are the source of truth for status
  let status = "Present"; // Default for when logs exist but no flags
  if (flags.includes("Leave")) status = "Leave";
  else if (flags.includes("Late")) status = "Late";
  else if (flags.includes("Early")) status = "Early";

  if (status === "Leave") {
    return { status: "Leave", clockIn: null, clockOut: null, totalHours: 0 };
  }

  const inLogs = logs
    .filter((l) => l.type === "IN")
    .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
  const outLogs = logs
    .filter((l) => l.type === "OUT")
    .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

  const clockIn = inLogs.length ? safeDate(inLogs[0].timestamp) : null;
  const clockOut =
    outLogs.length ? safeDate(outLogs[outLogs.length - 1].timestamp) : null;

  let totalHours = 0;
  if (clockIn && clockOut) {
    totalHours = (clockOut - clockIn) / (1000 * 60 * 60);
  }

  return { status, clockIn, clockOut, totalHours };
};

const DailyLogRow = ({ dailyLog, isAllStaff, staffList }) => {
  const [isOpen, setIsOpen] = useState(false);

  const summary = useMemo(() => calculateSummary(dailyLog), [dailyLog]);

  const staffMember =
    isAllStaff && dailyLog.adminId ?
      staffList.find((s) => s._id === dailyLog.adminId._id)
    : null;

  return (
    <>
      <tr
        onClick={() => setIsOpen(!isOpen)}
        className="border-b border-slate-200 hover:bg-slate-50 cursor-pointer transition-colors"
      >
        {isAllStaff && (
          <td className="p-4 font-medium text-slate-800">
            {staffMember ? staffMember.name : "Unknown"}
          </td>
        )}
        <td className="p-4 font-medium text-slate-800">{dailyLog.date}</td>
        <td className="p-4">
          <StatusBadge status={summary.status} />
        </td>
        <td className="p-4 text-slate-600">
          {summary.clockIn ?
            summary.clockIn.toLocaleTimeString("en-IN", {
              timeZone: "Asia/Kolkata",
            })
          : "—"}
        </td>
        <td className="p-4 text-slate-600">
          {summary.clockOut ?
            summary.clockOut.toLocaleTimeString("en-IN", {
              timeZone: "Asia/Kolkata",
            })
          : "—"}
        </td>
        <td className="p-4 font-medium text-slate-800">
          {summary.totalHours.toFixed(2)} hrs
        </td>
        <td className="p-4 text-right">
          <ChevronDown
            className={`w-5 h-5 text-slate-400 transition-transform ${
              isOpen ? "rotate-180" : ""
            }`}
          />
        </td>
      </tr>
      {isOpen && (
        <tr className="bg-slate-50">
          <td colSpan={isAllStaff ? "7" : "6"} className="p-4">
            <div className="space-y-2">
              <h4 className="font-semibold text-sm text-slate-700 mb-2">
                Detailed Logs:
              </h4>
              {[...dailyLog.logs]
                .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
                .map((log, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-4 text-sm text-slate-600"
                  >
                    <span
                      className={`font-semibold ${
                        log.type === "IN" ? "text-green-600" : "text-red-600"
                      }`}
                    >
                      {log.type}
                    </span>
                    <span>
                      {safeDate(log.timestamp)?.toLocaleString("en-IN", {
                        timeZone: "Asia/Kolkata",
                      }) || "Invalid time"}
                    </span>
                    {log.reason && (
                      <span className="italic text-slate-500">
                        ({log.reason})
                      </span>
                    )}
                  </div>
                ))}
            </div>
          </td>
        </tr>
      )}
    </>
  );
};

export default function SupremeView({
  staffList = [],
  report = { logs: [], meta: {}, summary: {} },
  fetchReport,
}) {
  const [selected, setSelected] = useState("all");
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  });
  const [activeTab, setActiveTab] = useState("attendance"); // New state for tabs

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
    if (selected !== "all") return report.logs;

    return [...report.logs].sort((a, b) => {
      const aIn = a.logs.find((l) => l.type === "IN");
      const bIn = b.logs.find((l) => l.type === "IN");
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

  const handleExport = () => {
    const dataToExport = sortedLogs.map((log) => {
      // Use the same reliable summary calculation for the export
      const summary = calculateSummary(log);
      const staffMember = staffList.find((s) => s._id === log.adminId?._id);

      let row = {
        Date: log.date,
      };

      if (selected === "all") {
        row.Name = staffMember?.name || "Unknown";
      }

      row = {
        ...row,
        Status: summary.status,
        "Clock In":
          summary.clockIn ?
            summary.clockIn.toLocaleTimeString("en-IN", {
              timeZone: "Asia/Kolkata",
            })
          : "—",
        "Clock Out":
          summary.clockOut ?
            summary.clockOut.toLocaleTimeString("en-IN", {
              timeZone: "Asia/Kolkata",
            })
          : "—",
        "Total Hours": summary.totalHours.toFixed(2),
      };

      return row;
    });

    const ws = utils.json_to_sheet(dataToExport);
    const wb = utils.book_new();
    utils.book_append_sheet(wb, ws, "Attendance Report");
    writeFile(
      wb,
      `Attendance-Report-${
        selected === "all" ? "All" : selectedOption?.label
      }-${month}.xlsx`,
    );
  };

  return (
    <div className="space-y-6">
      {/* Tab Navigation */}
      <div className="bg-white rounded-2xl p-2 w-130 shadow-sm border flex justify-around mb-6">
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
          className={`py-2 px-4 rounded-xl text-sm font-semibold transition-colors ${
            activeTab === "leaves" ?
              "bg-indigo-600 text-white"
            : "text-gray-700 hover:bg-gray-100"
          }`}
        >
          Leaves Report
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
                <h3 className="text-xl font-bold text-slate-800">
                  Attendance Reports
                </h3>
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
                    className="react-select-container"
                    classNamePrefix="react-select"
                    styles={{
                      control: (base) => ({
                        ...base,
                        backgroundColor: "white",
                        borderColor: "#e2e8f0",
                        padding: "2px",
                        borderRadius: "8px",
                        boxShadow: "none",
                        "&:hover": { borderColor: "#6366f1" },
                      }),
                      menu: (base) => ({
                        ...base,
                        zIndex: 9999,
                        borderRadius: "12px",
                        overflow: "hidden",
                        border: "1px solid #e2e8f0",
                      }),
                      option: (base, { isSelected, isFocused }) => ({
                        ...base,
                        backgroundColor:
                          isSelected ? "#e0e7ff"
                          : isFocused ? "#f1f5f9"
                          : "white",
                        color: "#1e293b",
                      }),
                    }}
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
                  <span>Export</span>
                </button>
              </div>
            </div>
          </div>

          {/* Summary Cards */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-5">
            <SummaryCard
              icon={Clock}
              title="Late Days"
              value={report.summary?.lateCount || 0}
              color="blue"
            />
            <SummaryCard
              icon={AlertTriangle}
              title="Early Leaves"
              value={report.summary?.earlyCount || 0}
              color="yellow"
            />
            <SummaryCard
              icon={Coffee}
              title="Leaves Taken"
              value={report.summary?.leaveCount || 0}
              color="red"
            />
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
                    {report.logs?.length > 0 ?
                      sortedLogs.map((r, index) => (
                        <DailyLogRow
                          key={`${r.date}-${r.adminId?._id || index}`}
                          dailyLog={r}
                          isAllStaff={selected === "all"}
                          staffList={staffList}
                        />
                      ))
                    : <tr>
                        <td
                          colSpan={selected === "all" ? 7 : 6}
                          className="p-8 text-center text-slate-500"
                        >
                          No records for this selection.
                        </td>
                      </tr>
                    }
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
        <SupremeLeavesReportSection staffList={staffList} />
      )}

      {activeTab === "holidays" && <SupremeHolidayReportSection />}
    </div>
  );
}

const SummaryCard = ({ icon: Icon, title, value, color }) => {
  const colors = {
    blue: "from-blue-500 to-blue-600",
    yellow: "from-yellow-500 to-yellow-600",
    red: "from-red-500 to-red-600",
  };
  return (
    <div
      className={`bg-gradient-to-br ${colors[color]} text-white rounded-2xl p-3 sm:p-5 flex items-center justify-between shadow-lg`}
    >
      <div>
        <div className="text-xs sm:text-sm font-medium opacity-80">{title}</div>
        <div className="text-xl sm:text-3xl font-bold">{value}</div>
      </div>
      <Icon className="w-6 h-6 sm:w-10 sm:h-10 opacity-30" />
    </div>
  );
};

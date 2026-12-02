import React, { useState, useEffect, useMemo } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Coffee,
  FileText,
  Upload,
  AlertTriangle,
  ExternalLink,
  Plus,
  Calendar,
  CheckCircle2,
  Clock,
  Sparkles,
  Search,
  Tag,
  AlertCircle,
} from "lucide-react";
import axios from "../../../axiosConfig";
import { useToast } from "./Toast";
import LeaveRequestModal from "./LeaveRequestModal";
import UploadDocumentModal from "./UploadDocumentModal";
import { format } from "date-fns";

const formatCalendarDate = (dateString) => {
  if (!dateString) return "—";
  if (typeof dateString === "string") {
    const match = dateString.trim().match(/^(\d{4}-\d{2}-\d{2})/);
    if (match) return match[1];
  }
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return "—";
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
};

const countInclusiveLeaveDays = (leave) => {
  const s = String(leave?.startDate || "").slice(0, 10);
  const e = String(leave?.endDate || leave?.startDate || "").slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return 1;
  const startMs = Date.parse(`${s}T00:00:00Z`);
  const endMs = /^\d{4}-\d{2}-\d{2}$/.test(e)
    ? Date.parse(`${e}T00:00:00Z`)
    : startMs;
  const diff = Math.round((endMs - startMs) / (1000 * 60 * 60 * 24)) + 1;
  return diff > 0 ? diff : 1;
};

export default function LeavesReportSection({ setShowLeavesReport }) {
  const [isLeaveRequestModalOpen, setIsLeaveRequestModalOpen] = useState(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [selectedLeaveForUpload, setSelectedLeaveForUpload] = useState(null);
  const [leaves, setLeaves] = useState([]);
  const [totalLeavesCount, setTotalLeavesCount] = useState(24);
  const [emergencyLeavesCount, setEmergencyLeavesCount] = useState(12);
  const [scheduledLeavesCount, setScheduledLeavesCount] = useState(12);
  const [loadingDocId, setLoadingDocId] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const { pushToast } = useToast();

  const fetchLeaveHistory = async () => {
    try {
      const response = await axios.get("/leaves");
      setLeaves(response.data);
      // Recalculate remaining days based on approved leave durations
      const approvedEmergencyDays = response.data
        .filter((l) => l.leaveType === "emergency" && l.status === "approved")
        .reduce((sum, l) => sum + countInclusiveLeaveDays(l), 0);
      const approvedScheduledDays = response.data
        .filter((l) => l.leaveType === "scheduled" && l.status === "approved")
        .reduce((sum, l) => sum + countInclusiveLeaveDays(l), 0);

      setEmergencyLeavesCount(Math.max(0, 12 - approvedEmergencyDays));
      setScheduledLeavesCount(Math.max(0, 12 - approvedScheduledDays));
      setTotalLeavesCount(
        Math.max(0, 24 - (approvedEmergencyDays + approvedScheduledDays))
      );
    } catch (error) {
      pushToast({
        title: "Error fetching leave history",
        message:
          error.response?.data?.message || "Could not fetch leave history.",
        intent: "error",
      });
    }
  };

  useEffect(() => {
    fetchLeaveHistory();

    const intervalId = setInterval(fetchLeaveHistory, 5000);
    const handleLeaveStatusUpdated = () => fetchLeaveHistory();
    window.addEventListener("leaveStatusUpdated", handleLeaveStatusUpdated);

    return () => {
      clearInterval(intervalId);
      window.removeEventListener("leaveStatusUpdated", handleLeaveStatusUpdated);
    };
  }, []);

  const handleUploadClick = (leaveId) => {
    setSelectedLeaveForUpload(leaveId);
    setIsUploadModalOpen(true);
  };

  const handleViewDocument = async (leave) => {
    const rawDoc = leave.documentUrl || "";
    const isPlaceholder =
      leave.isPlaceholderDocument ||
      (typeof rawDoc === "string" && rawDoc.toLowerCase().includes("example.com"));

    if (!rawDoc) {
      pushToast({
        title: "No Document",
        message: "No document was uploaded for this leave request.",
        intent: "info",
      });
      return;
    }

    if (isPlaceholder) {
      pushToast({
        title: "Document Unavailable",
        message:
          "This record contains a placeholder URL from earlier testing. The actual file was not uploaded to cloud storage. Please use 'Re-upload' to attach the real document.",
        intent: "warning",
      });
      return;
    }

    const leaveId = leave._id || leave.id;
    setLoadingDocId(leaveId);
    try {
      const res = await axios.get(`/leaves/${leaveId}/document-url`);
      const targetUrl = res.data?.viewUrl || res.data?.signedUrl;
      if (targetUrl) {
        window.open(targetUrl, "_blank", "noopener,noreferrer");
      } else {
        throw new Error("Document access URL not returned.");
      }
    } catch (err) {
      console.error("Error opening document:", err);
      pushToast({
        title: "Document Error",
        message: err.response?.data?.message || "Could not open leave document.",
        intent: "error",
      });
    } finally {
      setLoadingDocId(null);
    }
  };

  const approvedCount = useMemo(() => {
    return leaves.filter((l) => l.status === "approved").length;
  }, [leaves]);

  const filteredLeaves = useMemo(() => {
    if (!searchTerm.trim()) return leaves;
    const lower = searchTerm.toLowerCase().trim();
    return leaves.filter(
      (l) =>
        (l.reason || "").toLowerCase().includes(lower) ||
        (l.leaveType || "").toLowerCase().includes(lower) ||
        (l.status || "").toLowerCase().includes(lower)
    );
  }, [leaves, searchTerm]);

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
          onClick={() => setShowLeavesReport(false)}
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
            <Coffee className="w-7 h-7" />
          </div>
          <div>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">
              My Leaves & Time-Off Balance
            </h2>
            <p className="text-sm text-slate-500 mt-0.5 font-normal">
              Manage personal leave applications, track real-time approval status, and submit documents
            </p>
          </div>
        </div>

        <div className="hidden lg:flex flex-col items-end relative z-10 text-right pr-2">
          <span className="text-xs font-bold text-slate-800 tracking-wide flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#018ffc]" />
            Staff Portal • UDYVEXA Technologies
          </span>
          <span className="text-[11px] text-sky-600 font-medium">
            Annual Quota: 24 Paid Days
          </span>
        </div>
      </div>

      {/* 2. Four KPI Summary Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Available Balance */}
        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs relative overflow-hidden flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-slate-500">Remaining Balance</p>
            <p className="text-2xl font-black text-slate-900">{totalLeavesCount}</p>
            <p className="text-[11px] font-semibold text-sky-600">Total days available</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-sky-50 text-[#018ffc] flex items-center justify-center border border-sky-100 shadow-2xs">
            <Coffee className="w-6 h-6" />
          </div>
        </div>

        {/* Emergency Leaves Left */}
        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs relative overflow-hidden flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-slate-500">Emergency Leaves</p>
            <p className="text-2xl font-black text-slate-900">{emergencyLeavesCount}</p>
            <p className="text-[11px] font-semibold text-amber-600">12 allocated / yr</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center border border-amber-100 shadow-2xs">
            <AlertCircle className="w-6 h-6" />
          </div>
        </div>

        {/* Scheduled Leaves Left */}
        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs relative overflow-hidden flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-slate-500">Scheduled Leaves</p>
            <p className="text-2xl font-black text-slate-900">{scheduledLeavesCount}</p>
            <p className="text-[11px] font-semibold text-purple-600">12 allocated / yr</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center border border-purple-100 shadow-2xs">
            <Calendar className="w-6 h-6" />
          </div>
        </div>

        {/* Approved Leaves Count */}
        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs relative overflow-hidden flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-slate-500">Approved Leaves</p>
            <p className="text-2xl font-black text-slate-900">{approvedCount}</p>
            <p className="text-[11px] font-semibold text-emerald-600">Used this year</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100 shadow-2xs">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* 3. Floating Filter & Action Toolbar */}
      <div className="bg-white rounded-2xl p-3 shadow-xs border border-slate-200/80 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center bg-slate-50/70 px-3.5 py-2 rounded-xl border border-slate-200 w-full sm:w-80 shadow-2xs">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            type="text"
            placeholder="Search my applications..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="bg-transparent outline-none ml-2 text-xs sm:text-sm text-slate-700 font-medium w-full placeholder:text-slate-400"
          />
        </div>

        <button
          type="button"
          onClick={() => setIsLeaveRequestModalOpen(true)}
          className="w-full sm:w-auto px-5 py-2.5 bg-gradient-to-r from-[#018ffc] to-[#005bb5] hover:from-[#007fe0] hover:to-[#004ca3] text-white rounded-full font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-sm shadow-blue-500/25 transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Apply For Leave</span>
        </button>
      </div>

      {/* 4. Applications Records Table */}
      <div className="bg-white rounded-3xl shadow-xs border border-slate-200/80 overflow-hidden">
        <div className="p-4 md:p-5 border-b border-slate-100 flex items-center justify-between bg-white">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-sky-50 text-[#018ffc] flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4" />
            </div>
            <h3 className="font-bold text-slate-900 text-base">
              My Application History
            </h3>
          </div>
          <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-3 py-1 rounded-full border border-slate-200/60">
            {filteredLeaves.length} {filteredLeaves.length === 1 ? "record" : "records"}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="px-6 py-3.5">Applied Date</th>
                <th className="px-6 py-3.5">Type</th>
                <th className="px-6 py-3.5">Start Date</th>
                <th className="px-6 py-3.5">End Date</th>
                <th className="px-6 py-3.5">Status</th>
                <th className="px-6 py-3.5">Reason</th>
                <th className="px-6 py-3.5 text-right">Document</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredLeaves.length > 0 ? (
                filteredLeaves.map((leave) => {
                  const leaveId = leave._id || leave.id;
                  const rawDoc = leave.documentUrl || "";
                  const isPlaceholder =
                    leave.isPlaceholderDocument ||
                    (typeof rawDoc === "string" && rawDoc.toLowerCase().includes("example.com"));
                  const hasRealDoc =
                    Boolean(rawDoc && !isPlaceholder) || Boolean(leave.hasDocument);
                  const isOpening = loadingDocId === leaveId;

                  return (
                    <tr
                      key={leaveId}
                      className="border-b border-slate-100 hover:bg-sky-50/40 transition-colors"
                    >
                      <td className="px-6 py-4 text-xs font-medium text-slate-500">
                        {leave.createdAt ? format(new Date(leave.createdAt), "yyyy-MM-dd") : "—"}
                      </td>
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize bg-slate-100 text-slate-700">
                          <Tag className="w-3 h-3 text-slate-400" />
                          {leave.leaveType}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-xs font-semibold text-slate-700">
                        {formatCalendarDate(leave.startDate)}
                      </td>
                      <td className="px-6 py-4 text-xs font-semibold text-slate-700">
                        {formatCalendarDate(leave.endDate)}
                      </td>
                      <td className="px-6 py-4">
                        {leave.status === "approved" && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/80 shadow-2xs">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            Approved
                          </span>
                        )}
                        {leave.status === "pending" && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200/80 shadow-2xs">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                            Pending
                          </span>
                        )}
                        {leave.status === "rejected" && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200/80 shadow-2xs">
                            Rejected
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-700 max-w-[200px] truncate">
                        {leave.reason}
                      </td>
                      <td className="px-6 py-4 text-right">
                        {hasRealDoc ? (
                          <div className="inline-flex items-center gap-2 justify-end">
                            <button
                              type="button"
                              onClick={() => handleViewDocument(leave)}
                              disabled={isOpening}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-sky-50 hover:bg-sky-100 text-[#018ffc] text-xs font-semibold rounded-lg transition cursor-pointer disabled:opacity-60 border border-sky-100"
                            >
                              {isOpening ? (
                                <>
                                  <div className="w-3 h-3 border-2 border-[#018ffc] border-t-transparent rounded-full animate-spin" />
                                  <span>Opening...</span>
                                </>
                              ) : (
                                <>
                                  <FileText className="w-3.5 h-3.5" />
                                  <span>View Doc</span>
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleUploadClick(leaveId)}
                              className="text-xs text-slate-400 hover:text-[#018ffc] transition cursor-pointer font-medium"
                              title="Replace or update document"
                            >
                              Update
                            </button>
                          </div>
                        ) : isPlaceholder ? (
                          <div className="inline-flex items-center gap-1.5 justify-end">
                            <button
                              type="button"
                              onClick={() => handleViewDocument(leave)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-50 text-amber-800 hover:bg-amber-100 text-xs font-medium rounded-lg transition cursor-pointer border border-amber-200/70"
                            >
                              <AlertTriangle className="w-3 h-3" />
                              <span>Seed Ref</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleUploadClick(leaveId)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#018ffc] hover:bg-[#007fe0] text-white text-xs font-semibold rounded-lg transition shadow-2xs cursor-pointer"
                            >
                              <Upload className="w-3 h-3" />
                              <span>Upload Doc</span>
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleUploadClick(leaveId)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-sky-50 text-slate-600 hover:text-[#018ffc] text-xs font-semibold rounded-lg transition cursor-pointer border border-slate-200/60"
                          >
                            <Upload className="w-3.5 h-3.5" />
                            <span>Attach Doc</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="7" className="py-12 text-center text-slate-400">
                    <p className="font-bold text-slate-700 text-sm">No leave applications found</p>
                    <p className="text-xs text-slate-400 mt-1">Submit a leave application when you need time off.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <LeaveRequestModal
        isOpen={isLeaveRequestModalOpen}
        onClose={() => setIsLeaveRequestModalOpen(false)}
        onLeaveApplied={fetchLeaveHistory}
      />
      <UploadDocumentModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        leaveId={selectedLeaveForUpload}
        onDocumentUploaded={fetchLeaveHistory}
      />
    </motion.div>
  );
}

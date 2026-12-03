import React, { useState, useMemo } from "react";
import {
  AlertCircle,
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  Coffee,
  FileText,
  Plus,
  Search,
  Tag,
  Upload,
} from "lucide-react";
import { format } from "date-fns";
import axios from "../../../axiosConfig";
import { useToast } from "../attendance/Toast";
import UploadDocumentModal from "../attendance/UploadDocumentModal";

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

const getDayCount = (startStr, endStr) => {
  const s = formatCalendarDate(startStr);
  const e = formatCalendarDate(endStr || startStr);
  if (s === "—" || e === "—") return 1;
  const diff = Math.round((new Date(e) - new Date(s)) / (1000 * 60 * 60 * 24)) + 1;
  return diff > 0 ? diff : 1;
};

export default function EmployeeLeaveReportView({
  leaves = [],
  quota = {
    totalLimit: 30,
    totalTaken: 0,
    totalRemaining: 30,
    scheduledTaken: 0,
    emergencyTaken: 0,
    usagePercent: 0,
  },
  onRefresh,
  onNavigateTab,
}) {
  const { pushToast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [loadingDocId, setLoadingDocId] = useState(null);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [selectedLeaveForUpload, setSelectedLeaveForUpload] = useState(null);

  const counts = useMemo(() => {
    return {
      all: leaves.length,
      pending: leaves.filter((l) => l.status === "pending").length,
      approved: leaves.filter((l) => l.status === "approved").length,
      rejected: leaves.filter((l) => l.status === "rejected").length,
    };
  }, [leaves]);

  const filteredLeaves = useMemo(() => {
    const lower = searchTerm.toLowerCase().trim();
    return leaves.filter((l) => {
      const matchesStatus = statusFilter === "all" || l.status === statusFilter;
      const matchesSearch =
        !lower ||
        (l.reason || "").toLowerCase().includes(lower) ||
        (l.leaveType || "").toLowerCase().includes(lower) ||
        (l.status || "").toLowerCase().includes(lower) ||
        formatCalendarDate(l.startDate).includes(lower);
      return matchesStatus && matchesSearch;
    });
  }, [leaves, searchTerm, statusFilter]);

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
          "This record contains a placeholder URL. Please use Upload Doc to attach the real document.",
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
      const errMsg =
        err.response?.data?.message ||
        err.message ||
        "Failed to open leave document.";
      pushToast({
        title: "Document Unavailable",
        message: errMsg,
        intent: "error",
      });
    } finally {
      setLoadingDocId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Quota & Status Analytics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Leave Utilization</p>
            <p className="text-2xl font-black text-slate-900 mt-0.5 tabular-nums">
              {quota.totalTaken ?? 0} / {quota.totalLimit ?? 30}
            </p>
            <p className="text-[11px] font-semibold text-[#018ffc]">
              {quota.totalRemaining ?? 30} days remaining
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-sky-50 text-[#018ffc] flex items-center justify-center border border-sky-100">
            <Coffee className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Scheduled Taken</p>
            <p className="text-2xl font-black text-slate-900 mt-0.5 tabular-nums">
              {quota.scheduledTaken ?? 0}
            </p>
            <p className="text-[11px] font-semibold text-purple-600">Shared 30-day pool</p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center border border-purple-100">
            <Calendar className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Emergency Taken</p>
            <p className="text-2xl font-black text-slate-900 mt-0.5 tabular-nums">
              {quota.emergencyTaken ?? 0}
            </p>
            <p className="text-[11px] font-semibold text-amber-600">Shared 30-day pool</p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center border border-amber-100">
            <AlertCircle className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Approved Requests</p>
            <p className="text-2xl font-black text-slate-900 mt-0.5 tabular-nums">
              {counts.approved}
            </p>
            <p className="text-[11px] font-semibold text-emerald-600">
              {counts.pending} pending review
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="bg-white rounded-2xl p-3.5 shadow-xs border border-slate-200/80 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: "all", label: "All", count: counts.all },
            { id: "pending", label: "Pending", count: counts.pending },
            { id: "approved", label: "Approved", count: counts.approved },
            { id: "rejected", label: "Rejected", count: counts.rejected },
          ].map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={() => setStatusFilter(pill.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer inline-flex items-center gap-1.5 ${
                statusFilter === pill.id
                  ? "bg-[#102B50] text-white shadow-2xs"
                  : "bg-slate-100/80 text-slate-600 hover:bg-slate-200/70"
              }`}
            >
              <span>{pill.label}</span>
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                  statusFilter === pill.id
                    ? "bg-white/20 text-white"
                    : "bg-white text-slate-600"
                }`}
              >
                {pill.count}
              </span>
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="flex items-center bg-slate-50/80 px-3.5 py-2 rounded-xl border border-slate-200 w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              type="text"
              placeholder="Search reason, type, date..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-transparent outline-none ml-2 text-xs sm:text-sm text-slate-700 font-medium w-full placeholder:text-slate-400"
            />
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab?.("request")}
            className="px-4 py-2 bg-gradient-to-r from-[#018ffc] to-[#005bb5] hover:from-[#007fe0] hover:to-[#004ca3] text-white rounded-xl font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 shadow-xs transition cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>New Request</span>
          </button>
        </div>
      </div>

      {/* Leave History Table */}
      <div className="bg-white rounded-3xl shadow-xs border border-slate-200/80 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-sky-50 text-[#018ffc] flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </div>
            <h3 className="font-bold text-slate-900 text-sm sm:text-base">
              My Leave History
            </h3>
          </div>
          <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-3 py-1 rounded-full">
            {filteredLeaves.length} {filteredLeaves.length === 1 ? "record" : "records"}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="px-5 py-3.5">Applied</th>
                <th className="px-5 py-3.5">Category</th>
                <th className="px-5 py-3.5">Leave Period</th>
                <th className="px-5 py-3.5">Duration</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Reason</th>
                <th className="px-5 py-3.5 text-right">Document</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredLeaves.length > 0 ? (
                filteredLeaves.map((leave) => {
                  const leaveId = leave._id || leave.id;
                  const rawDoc = leave.documentUrl || "";
                  const isPlaceholder =
                    leave.isPlaceholderDocument ||
                    (typeof rawDoc === "string" &&
                      rawDoc.toLowerCase().includes("example.com"));
                  const hasRealDoc =
                    Boolean(rawDoc && !isPlaceholder) || Boolean(leave.hasDocument);
                  const isOpening = loadingDocId === leaveId;
                  const days = getDayCount(leave.startDate, leave.endDate);

                  return (
                    <tr
                      key={leaveId}
                      className="hover:bg-sky-50/35 transition-colors"
                    >
                      <td className="px-5 py-4 text-xs font-medium text-slate-500 whitespace-nowrap">
                        {leave.createdAt
                          ? format(new Date(leave.createdAt), "yyyy-MM-dd")
                          : "—"}
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold capitalize ${
                            leave.leaveType === "emergency"
                              ? "bg-amber-50 text-amber-800 border border-amber-200/70"
                              : "bg-sky-50 text-[#102B50] border border-sky-200/70"
                          }`}
                        >
                          <Tag className="w-3 h-3" />
                          {leave.leaveType}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-xs font-semibold text-slate-700 whitespace-nowrap tabular-nums">
                        {formatCalendarDate(leave.startDate)} →{" "}
                        {formatCalendarDate(leave.endDate)}
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-700 bg-slate-100 px-2.5 py-0.5 rounded-lg tabular-nums">
                          <Clock className="w-3 h-3 text-slate-400" />
                          {days} {days === 1 ? "day" : "days"}
                        </span>
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        {leave.status === "approved" && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            Approved
                          </span>
                        )}
                        {leave.status === "pending" && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200/80">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                            Pending
                          </span>
                        )}
                        {leave.status === "rejected" && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200/80">
                            Rejected
                          </span>
                        )}
                      </td>
                      <td
                        className="px-5 py-4 text-xs text-slate-700 max-w-[220px] truncate"
                        title={leave.reason}
                      >
                        {leave.reason}
                      </td>
                      <td className="px-5 py-4 text-right whitespace-nowrap">
                        {hasRealDoc ? (
                          <div className="inline-flex items-center gap-2 justify-end">
                            <button
                              type="button"
                              onClick={() => handleViewDocument(leave)}
                              disabled={isOpening}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-sky-50 hover:bg-sky-100 text-[#018ffc] text-xs font-semibold rounded-lg transition cursor-pointer disabled:opacity-60 border border-sky-100"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              <span>{isOpening ? "Opening..." : "View Doc"}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleUploadClick(leaveId)}
                              className="text-xs text-slate-400 hover:text-[#018ffc] transition cursor-pointer font-medium"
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
                              <span>Ref</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleUploadClick(leaveId)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#018ffc] hover:bg-[#007fe0] text-white text-xs font-semibold rounded-lg transition cursor-pointer"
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
                    <p className="font-bold text-slate-700 text-sm">
                      No matching leave records
                    </p>
                    <p className="text-xs text-slate-400 mt-1">
                      Adjust filters or submit a new leave application.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <UploadDocumentModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        leaveId={selectedLeaveForUpload}
        onDocumentUploaded={() => {
          window.dispatchEvent(new CustomEvent("leaveStatusUpdated"));
          onRefresh?.();
        }}
      />
    </div>
  );
}

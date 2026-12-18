import React, { useState, useMemo } from "react";
import {
  AlertCircle,
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  Coffee,
  FileText,
  Loader2,
  Plus,
  RotateCcw,
  Search,
  Tag,
  Upload,
  X,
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
  const [revokeTarget, setRevokeTarget] = useState(null);
  const [revokeReason, setRevokeReason] = useState("");
  const [revokeError, setRevokeError] = useState("");
  const [isRevoking, setIsRevoking] = useState(false);

  const counts = useMemo(() => {
    return {
      all: leaves.length,
      pending: leaves.filter((l) => l.status === "pending").length,
      approved: leaves.filter((l) => l.status === "approved").length,
      rejected: leaves.filter((l) => l.status === "rejected").length,
      revoked: leaves.filter((l) => l.status === "revoked").length,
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

  const openRevokeModal = (leave) => {
    setRevokeTarget(leave);
    setRevokeReason("");
    setRevokeError("");
  };

  const closeRevokeModal = () => {
    if (isRevoking) return;
    setRevokeTarget(null);
    setRevokeReason("");
    setRevokeError("");
  };

  const handleConfirmRevoke = async (e) => {
    if (e) e.preventDefault();
    if (!revokeTarget || isRevoking) return;

    const leaveId = revokeTarget._id || revokeTarget.id;
    const isPending = revokeTarget.status === "pending";

    if (!isPending && !revokeReason.trim()) {
      setRevokeError("Please provide a reason for revoking this leave request.");
      return;
    }

    setIsRevoking(true);
    setRevokeError("");
    try {
      if (isPending) {
        await axios.delete(`/leaves/${leaveId}`);
        pushToast({
          title: "Leave Revoked",
          message: "Your pending leave request has been deleted.",
          intent: "success",
        });
      } else {
        await axios.post(`/leaves/${leaveId}/revoke`, {
          revokeReason: revokeReason.trim(),
        });
        pushToast({
          title: "Leave Revoked",
          message:
            "Your leave has been revoked and the reason is now visible to the admin.",
          intent: "success",
        });
      }

      setRevokeTarget(null);
      setRevokeReason("");
      setRevokeError("");
      window.dispatchEvent(new CustomEvent("leaveStatusUpdated"));
      onRefresh?.();
    } catch (err) {
      console.error("Failed to revoke leave:", err);
      const errMsg =
        err.response?.data?.message ||
        err.message ||
        "Failed to revoke leave request.";
      setRevokeError(errMsg);
      pushToast({
        title: "Revoke Failed",
        message: errMsg,
        intent: "error",
      });
    } finally {
      setIsRevoking(false);
    }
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
            { id: "revoked", label: "Revoked", count: counts.revoked },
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
                <th className="px-5 py-3.5 text-right">Actions</th>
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
                        {leave.status === "revoked" && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200/80">
                            <RotateCcw className="w-3 h-3 text-slate-600" />
                            Revoked
                          </span>
                        )}
                      </td>
                      <td
                        className="px-5 py-4 text-xs text-slate-700 max-w-[220px]"
                        title={
                          leave.status === "revoked" && leave.revokeReason
                            ? `${leave.reason} | Revoke reason: ${leave.revokeReason}`
                            : leave.reason
                        }
                      >
                        <p className="truncate">{leave.reason}</p>
                        {leave.status === "revoked" && leave.revokeReason && (
                          <p className="text-[11px] text-rose-600 font-medium truncate mt-0.5">
                            Revoked: {leave.revokeReason}
                          </p>
                        )}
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
                      <td className="px-5 py-4 text-right whitespace-nowrap">
                        {["pending", "approved", "rejected"].includes(leave.status) ? (
                          <button
                            type="button"
                            onClick={() => openRevokeModal(leave)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold rounded-lg transition cursor-pointer border border-rose-200/80"
                            title={
                              leave.status === "pending"
                                ? "Revoke and delete pending leave"
                                : "Revoke leave with reason"
                            }
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Revoke</span>
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400 font-medium">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="8" className="py-12 text-center text-slate-400">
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

      {revokeTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={closeRevokeModal}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl border border-slate-200/80 w-full max-w-md overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-gradient-to-r from-[#092344] via-[#102B50] to-[#153969] px-5 py-4 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-rose-500/20 border border-rose-400/30 flex items-center justify-center text-rose-200">
                  <RotateCcw className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-bold">
                    {revokeTarget.status === "pending"
                      ? "Revoke Pending Leave"
                      : "Revoke Leave Request"}
                  </h3>
                  <p className="text-[11px] text-sky-200/90 capitalize">
                    {revokeTarget.leaveType} &bull;{" "}
                    {formatCalendarDate(revokeTarget.startDate)} →{" "}
                    {formatCalendarDate(revokeTarget.endDate)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeRevokeModal}
                disabled={isRevoking}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-sky-200 hover:text-white hover:bg-white/10 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmRevoke} className="p-5 space-y-4">
              {revokeTarget.status === "pending" ? (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200/80 text-xs text-amber-900 leading-relaxed">
                  This leave request is still <strong>Pending</strong>. Revoking
                  it will permanently delete the request from the database and
                  remove it from Super Admin review.
                </div>
              ) : (
                <>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-600 leading-relaxed">
                    This leave has already been{" "}
                    <strong className="capitalize text-slate-800">
                      {revokeTarget.status}
                    </strong>
                    . Please submit a reason for revoking it — this reason will
                    be visible to the Super Admin.
                  </div>

                  <div>
                    <label
                      htmlFor="leave-revoke-reason"
                      className="block text-xs font-bold text-[#102B50] uppercase tracking-wider mb-1.5"
                    >
                      Revoke Reason <span className="text-rose-500">*</span>
                    </label>
                    <textarea
                      id="leave-revoke-reason"
                      rows={3}
                      value={revokeReason}
                      onChange={(e) => {
                        setRevokeReason(e.target.value);
                        if (revokeError) setRevokeError("");
                      }}
                      placeholder="Explain why you want to revoke this approved/rejected leave..."
                      className="w-full px-3.5 py-2.5 text-sm bg-slate-50/70 focus:bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#1677E8]/20 focus:border-[#1677E8] outline-none resize-none text-slate-800 placeholder:text-slate-400"
                      required
                    />
                  </div>
                </>
              )}

              {revokeError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{revokeError}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={closeRevokeModal}
                  disabled={isRevoking}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isRevoking}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-semibold transition inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isRevoking ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Revoking...</span>
                    </>
                  ) : (
                    <>
                      <RotateCcw className="w-4 h-4" />
                      <span>
                        {revokeTarget.status === "pending"
                          ? "Confirm Delete"
                          : "Submit Revoke"}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronDown,
  FileText,
  MessageSquare,
  Tag,
  Check,
  X,
  ExternalLink,
  AlertTriangle,
  Calendar,
  Clock,
  User,
  CheckCircle2,
  XCircle,
  RotateCcw,
} from "lucide-react";
import axios from "../../../axiosConfig";
import { useToast } from "./Toast";

export default function LeaveLogRow({ leave, onUpdateStatus }) {
  const [isOpen, setIsOpen] = useState(false);
  const [loadingDoc, setLoadingDoc] = useState(false);
  const { pushToast } = useToast();

  // Calendar date helper ensuring exact YYYY-MM-DD display without timezone shift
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

  const calculateDays = (start, end) => {
    if (!start) return 1;
    const s = new Date(start);
    const e = new Date(end || start);
    const diffTime = Math.abs(e.getTime() - s.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
    return isNaN(diffDays) ? 1 : diffDays;
  };

  const daysCount = calculateDays(leave.startDate, leave.endDate);

  const rawDoc = leave.documentUrl || "";
  const isPlaceholder =
    leave.isPlaceholderDocument ||
    (typeof rawDoc === "string" && rawDoc.toLowerCase().includes("example.com"));
  const hasRealDoc =
    Boolean(rawDoc && !isPlaceholder) || Boolean(leave.hasDocument);

  const handleViewDocument = async (e) => {
    e.stopPropagation();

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
          "This record contains a placeholder reference from earlier testing. The actual file was not uploaded to cloud storage.",
        intent: "warning",
      });
      return;
    }

    setLoadingDoc(true);
    try {
      const leaveId = leave._id || leave.id;
      const res = await axios.get(`/leaves/${leaveId}/document-url`);
      const targetUrl = res.data?.viewUrl || res.data?.signedUrl;

      if (targetUrl) {
        window.open(targetUrl, "_blank", "noopener,noreferrer");
      } else {
        throw new Error("Document access URL not returned.");
      }
    } catch (err) {
      console.error("Error retrieving leave document URL:", err);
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
      setLoadingDoc(false);
    }
  };

  const employeeName = leave.user?.name || "Staff Member";
  const employeeEmail = leave.user?.email || "";
  const initial = employeeName.charAt(0).toUpperCase();

  const isApproved = leave.status === "approved";
  const isPending = leave.status === "pending";
  const isRejected = leave.status === "rejected";
  const isRevoked = leave.status === "revoked";

  return (
    <>
      <tr
        onClick={() => setIsOpen(!isOpen)}
        className={`border-b border-slate-100 hover:bg-sky-50/40 transition-colors cursor-pointer group ${
          isOpen ? "bg-sky-50/30" : ""
        }`}
      >
        {/* Employee */}
        <td className="px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-sky-100 to-blue-200 border border-sky-300/50 text-[#018ffc] font-black text-xs flex items-center justify-center shrink-0 shadow-2xs">
              {initial}
            </div>
            <div>
              <p className="font-bold text-slate-800 text-sm group-hover:text-[#018ffc] transition-colors">
                {employeeName}
              </p>
              {employeeEmail && (
                <p className="text-[11px] text-slate-400 font-normal leading-tight">
                  {employeeEmail}
                </p>
              )}
            </div>
          </div>
        </td>

        {/* Leave Type */}
        <td className="px-5 py-4">
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold capitalize border ${
              leave.leaveType === "emergency"
                ? "bg-amber-50 text-amber-700 border-amber-200/80"
                : leave.leaveType === "scheduled"
                ? "bg-sky-50 text-[#0066cc] border-sky-200/80"
                : "bg-purple-50 text-purple-700 border-purple-200/80"
            }`}
          >
            <Tag className="w-3 h-3 shrink-0" />
            {leave.leaveType || "Standard"}
          </span>
        </td>

        {/* Start & End Dates */}
        <td className="px-5 py-4 text-xs font-medium text-slate-600">
          <div className="flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>
              {formatCalendarDate(leave.startDate)}
              {leave.endDate && leave.endDate !== leave.startDate && (
                <span className="text-slate-400"> → {formatCalendarDate(leave.endDate)}</span>
              )}
            </span>
          </div>
        </td>

        {/* Duration Days */}
        <td className="px-5 py-4">
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700 font-bold text-xs">
            <Clock className="w-3 h-3 text-slate-400" />
            {daysCount} {daysCount === 1 ? "day" : "days"}
          </span>
        </td>

        {/* Status */}
        <td className="px-5 py-4">
          {isApproved && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/80 shadow-2xs">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              Approved
            </span>
          )}
          {isPending && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200/80 shadow-2xs">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
              Pending
            </span>
          )}
          {isRejected && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200/80 shadow-2xs">
              <XCircle className="w-3.5 h-3.5 text-rose-600" />
              Rejected
            </span>
          )}
          {isRevoked && (
            <div className="inline-flex flex-col items-start gap-0.5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700 border border-slate-300/80 shadow-2xs capitalize">
                <RotateCcw className="w-3.5 h-3.5 text-slate-600" />
                Revoked{leave.revokedFrom ? ` (${leave.revokedFrom})` : ""}
              </span>
              {leave.revokeReason && (
                <span
                  className="text-[11px] text-rose-600 font-medium max-w-[190px] truncate"
                  title={`Revoke reason: ${leave.revokeReason}`}
                >
                  Reason: {leave.revokeReason}
                </span>
              )}
            </div>
          )}
        </td>

        {/* Actions & Chevron Details */}
        <td className="px-5 py-4 text-right">
          <div className="flex items-center justify-end gap-2">
            {isPending && (
              <div
                className="flex items-center gap-1.5 mr-2"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={() => onUpdateStatus(leave._id || leave.id, "approved")}
                  title="Approve Leave"
                  className="w-7 h-7 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-600 border border-emerald-200/70 flex items-center justify-center transition shadow-2xs cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateStatus(leave._id || leave.id, "rejected")}
                  title="Reject Leave"
                  className="w-7 h-7 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200/70 flex items-center justify-center transition shadow-2xs cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
            <div
              className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors ${
                isOpen ? "bg-sky-100 text-[#018ffc]" : "bg-slate-50 text-slate-400 group-hover:text-slate-600"
              }`}
            >
              <ChevronDown
                className={`w-4 h-4 transition-transform duration-200 ${
                  isOpen ? "rotate-180" : ""
                }`}
              />
            </div>
          </div>
        </td>
      </tr>

      {/* Expandable Details Drawer */}
      <AnimatePresence>
        {isOpen && (
          <tr>
            <td colSpan="6" className="p-0">
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2, ease: "easeInOut" }}
                className="bg-slate-50/70 border-b border-slate-200/80 p-5 space-y-4"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Reason Card */}
                  <div className="bg-white p-4 rounded-2xl border border-slate-200/70 shadow-2xs">
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-500 mb-1.5 uppercase tracking-wide">
                      <MessageSquare className="w-4 h-4 text-[#018ffc]" />
                      <span>Employee Reason</span>
                    </div>
                    <p className="text-sm text-slate-800 leading-relaxed font-medium">
                      {leave.reason || "No explicit reason provided."}
                    </p>
                  </div>

                  {/* Comment / Note Card */}
                  <div className="bg-white p-4 rounded-2xl border border-slate-200/70 shadow-2xs">
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-500 mb-1.5 uppercase tracking-wide">
                      <Tag className="w-4 h-4 text-amber-500" />
                      <span>Admin Reviewer Note</span>
                    </div>
                    <p className="text-sm text-slate-700 leading-relaxed">
                      {leave.comment || "No reviewer comments attached."}
                    </p>
                  </div>

                  {/* Employee Revoke Reason Card (for revoked approved/rejected leaves) */}
                  {(isRevoked || leave.revokeReason) && (
                    <div className="md:col-span-2 bg-rose-50/60 p-4 rounded-2xl border border-rose-200/80 shadow-2xs">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                        <div className="flex items-center gap-2 text-xs font-bold text-rose-700 uppercase tracking-wide">
                          <RotateCcw className="w-4 h-4 text-rose-600" />
                          <span>Employee Revoke Reason</span>
                        </div>
                        <div className="flex items-center gap-2 text-[11px] font-semibold text-rose-600">
                          {leave.revokedFrom && (
                            <span className="px-2 py-0.5 rounded-full bg-white border border-rose-200 capitalize">
                              Previously {leave.revokedFrom}
                            </span>
                          )}
                          {leave.revokedAt && (
                            <span className="text-slate-500 font-medium">
                              Revoked on {formatCalendarDate(leave.revokedAt)}
                            </span>
                          )}
                        </div>
                      </div>
                      <p className="text-sm text-slate-800 leading-relaxed font-medium">
                        {leave.revokeReason || "No revoke reason provided."}
                      </p>
                    </div>
                  )}

                  {/* Supporting Document Banner */}
                  <div className="md:col-span-2 bg-white p-4 rounded-2xl border border-slate-200/70 shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          hasRealDoc
                            ? "bg-sky-50 text-[#018ffc] border border-sky-100"
                            : isPlaceholder
                            ? "bg-amber-50 text-amber-600 border border-amber-100"
                            : "bg-slate-100 text-slate-400"
                        }`}
                      >
                        <FileText className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-800">
                          Supporting Medical / Emergency Document
                        </p>
                        {hasRealDoc ? (
                          <p className="text-xs text-emerald-600 font-medium">
                            Verified persistent attachment in cloud vault
                          </p>
                        ) : isPlaceholder ? (
                          <p className="text-xs text-amber-600 font-medium flex items-center gap-1">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            Placeholder reference from initial seeding
                          </p>
                        ) : (
                          <p className="text-xs text-slate-400 font-normal">
                            No external file attached to this application
                          </p>
                        )}
                      </div>
                    </div>

                    <div>
                      {hasRealDoc ? (
                        <button
                          type="button"
                          onClick={handleViewDocument}
                          disabled={loadingDoc}
                          className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-[#018ffc] to-[#005bb5] hover:from-[#007fe0] hover:to-[#004ca3] text-white text-xs font-bold rounded-xl transition shadow-xs disabled:opacity-60 cursor-pointer"
                        >
                          {loadingDoc ? (
                            <>
                              <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                              <span>Opening...</span>
                            </>
                          ) : (
                            <>
                              <ExternalLink className="w-3.5 h-3.5" />
                              <span>View Document</span>
                            </>
                          )}
                        </button>
                      ) : isPlaceholder ? (
                        <button
                          type="button"
                          onClick={handleViewDocument}
                          className="flex items-center gap-1.5 px-3.5 py-1.5 bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200/80 text-xs font-semibold rounded-xl transition cursor-pointer"
                        >
                          <AlertTriangle className="w-3.5 h-3.5" />
                          <span>Inspect Seed URL</span>
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400 italic px-3 py-1 bg-slate-100 rounded-lg">
                          No file provided
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Bottom Decision Row for Pending Leaves */}
                {isPending && (
                  <div className="flex items-center justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => onUpdateStatus(leave._id || leave.id, "approved")}
                      className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition shadow-xs cursor-pointer active:scale-98"
                    >
                      <Check className="w-4 h-4" />
                      <span>Approve Leave Application</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateStatus(leave._id || leave.id, "rejected")}
                      className="flex items-center gap-2 px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl transition shadow-xs cursor-pointer active:scale-98"
                    >
                      <X className="w-4 h-4" />
                      <span>Reject Application</span>
                    </button>
                  </div>
                )}
              </motion.div>
            </td>
          </tr>
        )}
      </AnimatePresence>
    </>
  );
}

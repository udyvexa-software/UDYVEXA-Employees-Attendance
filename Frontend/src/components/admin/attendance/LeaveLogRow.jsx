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

  const DetailCard = ({ icon: Icon, label, value }) => (
    <div className="flex items-start gap-3 p-3 bg-slate-50 rounded-lg">
      <Icon className="w-5 h-5 text-slate-500 mt-1 shrink-0" />
      <div>
        <p className="text-xs font-semibold text-slate-500">{label}</p>
        <p className="text-sm text-slate-800 break-words">{value || "—"}</p>
      </div>
    </div>
  );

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
      // Fallback: try opening stream endpoint directly in new tab
      const leaveId = leave._id || leave.id;
      const streamUrl = `${axios.defaults.baseURL}/leaves/${leaveId}/document`;
      window.open(streamUrl, "_blank", "noopener,noreferrer");
    } finally {
      setLoadingDoc(false);
    }
  };

  return (
    <>
      <tr
        onClick={() => setIsOpen(!isOpen)}
        className="border-b border-slate-200 hover:bg-slate-50 cursor-pointer transition-colors"
      >
        <td className="p-3 font-medium text-slate-800">{leave.user?.name || "N/A"}</td>
        <td className="p-3 capitalize">{leave.leaveType}</td>
        <td className="p-3">{formatCalendarDate(leave.startDate)}</td>
        <td className="p-3">{formatCalendarDate(leave.endDate)}</td>
        <td className="p-3">
          <span
            className={`px-2.5 py-1 text-xs font-semibold rounded-full capitalize ${
              leave.status === "approved"
                ? "bg-green-100 text-green-800"
                : leave.status === "pending"
                ? "bg-yellow-100 text-yellow-800"
                : "bg-red-100 text-red-800"
            }`}
          >
            {leave.status}
          </span>
        </td>
        <td className="p-3 text-right">
          <ChevronDown
            className={`w-5 h-5 text-slate-400 inline-block transition-transform ${
              isOpen ? "rotate-180" : ""
            }`}
          />
        </td>
      </tr>
      <AnimatePresence>
        {isOpen && (
          <tr>
            <td colSpan="6" className="p-0">
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.25, ease: "easeInOut" }}
                className="bg-slate-100/60 border-b border-slate-200"
              >
                <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                  <DetailCard
                    icon={MessageSquare}
                    label="Reason"
                    value={leave.reason}
                  />
                  <DetailCard
                    icon={Tag}
                    label="Comment"
                    value={leave.comment}
                  />

                  {/* Supporting Document Section */}
                  <div className="md:col-span-2 p-3 bg-white rounded-lg border border-slate-200/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                          hasRealDoc
                            ? "bg-indigo-50 text-indigo-600"
                            : isPlaceholder
                            ? "bg-amber-50 text-amber-600"
                            : "bg-slate-100 text-slate-400"
                        }`}
                      >
                        <FileText size={18} />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-slate-700">
                          Supporting Document
                        </p>
                        {hasRealDoc ? (
                          <p className="text-xs text-emerald-600 font-medium">
                            Uploaded & available in persistent cloud storage
                          </p>
                        ) : isPlaceholder ? (
                          <p className="text-xs text-amber-600 font-medium flex items-center gap-1">
                            <AlertTriangle size={12} />
                            Placeholder URL — physical file not uploaded to cloud storage
                          </p>
                        ) : (
                          <p className="text-xs text-slate-400">
                            No document uploaded for this request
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
                          className="flex items-center gap-1.5 px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg transition shadow-2xs disabled:opacity-60 cursor-pointer"
                        >
                          {loadingDoc ? (
                            <>
                              <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                              <span>Loading...</span>
                            </>
                          ) : (
                            <>
                              <ExternalLink size={14} />
                              <span>View Document</span>
                            </>
                          )}
                        </button>
                      ) : isPlaceholder ? (
                        <button
                          type="button"
                          onClick={handleViewDocument}
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-100 text-amber-800 hover:bg-amber-200 text-xs font-semibold rounded-lg transition cursor-pointer"
                        >
                          <AlertTriangle size={14} />
                          <span>Placeholder Link</span>
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400 italic px-2 py-1 bg-slate-100 rounded-md">
                          No document uploaded
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {leave.status === "pending" && (
                  <div className="p-4 pt-0 flex justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => onUpdateStatus(leave._id, "approved")}
                      className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white text-sm font-semibold rounded-lg hover:bg-emerald-700 transition shadow-2xs cursor-pointer"
                    >
                      <Check size={16} />
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateStatus(leave._id, "rejected")}
                      className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white text-sm font-semibold rounded-lg hover:bg-red-700 transition shadow-2xs cursor-pointer"
                    >
                      <X size={16} />
                      Reject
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

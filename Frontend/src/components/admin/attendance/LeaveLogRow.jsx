import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, FileText, MessageSquare, Tag, Check, X } from "lucide-react";

export default function LeaveLogRow({ leave, onUpdateStatus }) {
  const [isOpen, setIsOpen] = useState(false);

  // Helper function to add one day and format as YYYY-MM-DD
  const formatDateAddDay = (dateString) => {
    if (!dateString) return "—";
    const date = new Date(dateString);
    date.setDate(date.getDate() + 1); // Add one day
    return date.toISOString().split("T")[0]; // Format as YYYY-MM-DD
  };

  const DetailCard = ({ icon: Icon, label, value }) => (
    <div className="flex items-start gap-3 p-3 bg-slate-50 rounded-lg">
      <Icon className="w-5 h-5 text-slate-500 mt-1" />
      <div>
        <p className="text-xs font-semibold text-slate-500">{label}</p>
        <p className="text-sm text-slate-800">{value || "—"}</p>
      </div>
    </div>
  );

  return (
    <>
      <tr
        onClick={() => setIsOpen(!isOpen)}
        className="border-b border-slate-200 hover:bg-slate-50 cursor-pointer transition-colors"
      >
        <td className="p-3">{leave.user?.name || "N/A"}</td>
        <td className="p-3 capitalize">{leave.leaveType}</td>
        <td className="p-3">{formatDateAddDay(leave.startDate)}</td> {/* Use helper */}
        <td className="p-3">{formatDateAddDay(leave.endDate)}</td>   {/* Use helper */}
        <td className="p-3 capitalize">{leave.status}</td>
        <td className="p-3 text-right">
          <ChevronDown
            className={`w-5 h-5 text-slate-400 transition-transform ${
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
                transition={{ duration: 0.3, ease: "easeInOut" }}
                className="bg-slate-100/50"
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

                  {leave.leaveType === "emergency" && leave.documentUrl && (
                    <div className="md:col-span-2">
                        <a
                            href={leave.documentUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-2 text-sm text-blue-600 hover:text-blue-800 font-semibold"
                        >
                            <FileText size={16} />
                            View Document
                        </a>
                    </div>
                  )}
                </div>
                {leave.status === "pending" && (
                    <div className="p-4 pt-0 flex justify-end gap-3">
                        <button
                            onClick={() => onUpdateStatus(leave._id, 'approved')}
                            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white text-sm rounded-lg hover:bg-green-700 transition-colors"
                        >
                            <Check size={16} />
                            Approve
                        </button>
                        <button
                            onClick={() => onUpdateStatus(leave._id, 'rejected')}
                            className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white text-sm rounded-lg hover:bg-red-700 transition-colors"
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

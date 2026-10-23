import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Coffee,
  FileText,
  Upload,
  AlertTriangle,
  ExternalLink,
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

export default function LeavesReportSection({ setShowLeavesReport, admin }) {
  const [isLeaveRequestModalOpen, setIsLeaveRequestModalOpen] = useState(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [selectedLeaveForUpload, setSelectedLeaveForUpload] = useState(null);
  const [leaves, setLeaves] = useState([]);
  const [totalLeavesCount, setTotalLeavesCount] = useState(24);
  const [emergencyLeavesCount, setEmergencyLeavesCount] = useState(12);
  const [scheduledLeavesCount, setScheduledLeavesCount] = useState(12);
  const [loadingDocId, setLoadingDocId] = useState(null);
  const { pushToast } = useToast();

  const fetchLeaveHistory = async () => {
    try {
      const response = await axios.get("/leaves");
      setLeaves(response.data);
      // Recalculate counts based on fetched and approved leaves
      const approvedEmergency = response.data.filter(
        (l) => l.leaveType === "emergency" && l.status === "approved"
      ).length;
      const approvedScheduled = response.data.filter(
        (l) => l.leaveType === "scheduled" && l.status === "approved"
      ).length;

      // Update counts based on initial allocation (12 each) minus approved
      setEmergencyLeavesCount(12 - approvedEmergency);
      setScheduledLeavesCount(12 - approvedScheduled);
      setTotalLeavesCount(24 - (approvedEmergency + approvedScheduled));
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

    // 3-second background polling for real-time leave status updates
    const intervalId = setInterval(fetchLeaveHistory, 3000);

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
      console.error("Error retrieving leave document URL:", err);
      // Fallback: try opening stream endpoint directly
      const streamUrl = `${axios.defaults.baseURL}/leaves/${leaveId}/document`;
      window.open(streamUrl, "_blank", "noopener,noreferrer");
    } finally {
      setLoadingDocId(null);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: 0.1 }}
      className="lg:col-span-3 space-y-6"
    >
      <div className="flex justify-between items-center mb-4">
        <button
          onClick={() => setShowLeavesReport(false)}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gray-100 text-gray-800 font-semibold border border-gray-200 hover:bg-gray-200 transition cursor-pointer"
        >
          <ArrowLeft size={16} /> Back to Attendance
        </button>
        <button
          onClick={() => setIsLeaveRequestModalOpen(true)}
          className="px-4 py-2 rounded-xl bg-yellow-100 text-yellow-800 font-semibold border border-yellow-200 hover:bg-yellow-200 transition disabled:opacity-70 cursor-pointer"
        >
          <span className="inline-flex items-center justify-center gap-2 text-sm sm:text-base">
            <Coffee size={16} /> Request Leave
          </span>
        </button>
      </div>

      <h2 className="text-2xl font-bold text-slate-800 mb-4">Leaves Report</h2>

      {/* Leave Counts */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-blue-100 p-4 rounded-lg shadow-sm flex flex-col items-center justify-center">
          <p className="text-sm text-blue-700">Total Leaves</p>
          <p className="text-3xl font-bold text-blue-800">{totalLeavesCount}</p>
        </div>
        <div className="bg-red-100 p-4 rounded-lg shadow-sm flex flex-col items-center justify-center">
          <p className="text-sm text-red-700">Emergency Leaves</p>
          <p className="text-3xl font-bold text-red-800">
            {emergencyLeavesCount}
          </p>
        </div>
        <div className="bg-green-100 p-4 rounded-lg shadow-sm flex flex-col items-center justify-center">
          <p className="text-sm text-green-700">Scheduled Leaves</p>
          <p className="text-3xl font-bold text-green-800">
            {scheduledLeavesCount}
          </p>
        </div>
      </div>

      {/* Leave History Table */}
      <div className="bg-white rounded-2xl shadow-sm border p-4 sm:p-6">
        <h3 className="font-semibold text-lg text-slate-800 mb-4">
          Leave History
        </h3>
        {leaves.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th
                    scope="col"
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                  >
                    Applied Date
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                  >
                    Leave Type
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                  >
                    Start Date
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                  >
                    End Date
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                  >
                    Status
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                  >
                    Reason
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider"
                  >
                    Document
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {leaves.map((leave) => {
                  const leaveId = leave._id || leave.id;
                  const rawDoc = leave.documentUrl || "";
                  const isPlaceholder =
                    leave.isPlaceholderDocument ||
                    (typeof rawDoc === "string" &&
                      rawDoc.toLowerCase().includes("example.com"));
                  const hasRealDoc =
                    Boolean(rawDoc && !isPlaceholder) ||
                    Boolean(leave.hasDocument);
                  const isOpening = loadingDocId === leaveId;

                  return (
                    <tr key={leaveId}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {leave.createdAt
                          ? format(new Date(leave.createdAt), "yyyy-MM-dd")
                          : "—"}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 capitalize">
                        {leave.leaveType}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {formatCalendarDate(leave.startDate)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {formatCalendarDate(leave.endDate)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <span
                          className={`px-2.5 py-1 inline-flex text-xs leading-5 font-semibold rounded-full capitalize ${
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
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 max-w-[200px] truncate">
                        {leave.reason}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        {hasRealDoc ? (
                          <div className="inline-flex items-center gap-2 justify-end">
                            <button
                              type="button"
                              onClick={() => handleViewDocument(leave)}
                              disabled={isOpening}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold rounded-lg transition cursor-pointer disabled:opacity-60"
                            >
                              {isOpening ? (
                                <>
                                  <div className="w-3 h-3 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
                                  <span>Opening...</span>
                                </>
                              ) : (
                                <>
                                  <FileText size={14} />
                                  <span>View Doc</span>
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleUploadClick(leaveId)}
                              className="text-xs text-slate-400 hover:text-indigo-600 underline cursor-pointer"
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
                              className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-50 text-amber-800 hover:bg-amber-100 text-xs font-medium rounded-lg transition cursor-pointer"
                              title="Placeholder reference from previous simulation"
                            >
                              <AlertTriangle size={13} />
                              <span>Placeholder</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleUploadClick(leaveId)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg transition shadow-2xs cursor-pointer"
                              title="Upload real document to cloud storage"
                            >
                              <Upload size={12} />
                              <span>Upload Real Doc</span>
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleUploadClick(leaveId)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-indigo-50 text-slate-600 hover:text-indigo-600 text-xs font-semibold rounded-lg transition cursor-pointer"
                            title="Upload document for this leave"
                          >
                            <Upload size={13} />
                            <span>Upload Doc</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-center text-gray-500">No leave history found.</p>
        )}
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

import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, Coffee } from "lucide-react";
import axios from "../../../axiosConfig";
import { useToast } from "./Toast";
import LeaveRequestModal from "./LeaveRequestModal";
import UploadDocumentModal from "./UploadDocumentModal"; // New import
import { format } from "date-fns";

export default function LeavesReportSection({ setShowLeavesReport, admin }) {
  const [isLeaveRequestModalOpen, setIsLeaveRequestModalOpen] = useState(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false); // New state
  const [selectedLeaveForUpload, setSelectedLeaveForUpload] = useState(null); // New state
  const [leaves, setLeaves] = useState([]);
  const [totalLeavesCount, setTotalLeavesCount] = useState(24);
  const [emergencyLeavesCount, setEmergencyLeavesCount] = useState(12);
  const [scheduledLeavesCount, setScheduledLeavesCount] = useState(12);
  const { pushToast } = useToast();

  const fetchLeaveHistory = async () => {
    try {
      const response = await axios.get("/leaves");
      setLeaves(response.data);
      // Recalculate counts based on fetched and approved leaves
      const approvedEmergency = response.data.filter(
        (l) => l.leaveType === "emergency" && l.status === "approved",
      ).length;
      const approvedScheduled = response.data.filter(
        (l) => l.leaveType === "scheduled" && l.status === "approved",
      ).length;

      // Update counts based on the initial request (12 each) and then subtract approved ones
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

    // 3-second background polling for real-time leave status updates (Approved / Rejected)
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
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gray-100 text-gray-800 font-semibold border border-gray-200 hover:bg-gray-200 transition"
        >
          <ArrowLeft size={16} /> Back to Attendance
        </button>
        <button
          onClick={() => setIsLeaveRequestModalOpen(true)}
          className="px-4 py-2 rounded-xl bg-yellow-100 text-yellow-800 font-semibold border border-yellow-200 hover:bg-yellow-200 transition disabled:opacity-70"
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
        {leaves.length > 0 ?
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
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                  >
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {leaves.map((leave) => (
                  <tr key={leave._id}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {format(new Date(leave.createdAt), "yyyy-MM-dd")}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 capitalize">
                      {leave.leaveType}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {format(new Date(leave.startDate), "yyyy-MM-dd")}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {format(new Date(leave.endDate), "yyyy-MM-dd")}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <span
                        className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                          leave.status === "approved" ?
                            "bg-green-100 text-green-800"
                          : leave.status === "pending" ?
                            "bg-yellow-100 text-yellow-800"
                          : "bg-red-100 text-red-800"
                        }`}
                      >
                        {leave.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {leave.reason}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      {leave.leaveType === "emergency" &&
                        leave.status === "approved" &&
                        !leave.documentUrl && (
                          <button
                            onClick={() => handleUploadClick(leave._id)}
                            className="text-indigo-600 hover:text-indigo-900 ml-2"
                            title="Upload Document"
                          >
                            +
                          </button>
                        )}
                      {leave.leaveType === "emergency" &&
                        leave.status === "approved" &&
                        leave.documentUrl && (
                          <a
                            href={leave.documentUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:text-blue-900 ml-2"
                          >
                            View Doc
                          </a>
                        )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        : <p className="text-center text-gray-500">No leave history found.</p>}
      </div>
      <LeaveRequestModal
        isOpen={isLeaveRequestModalOpen}
        onClose={() => setIsLeaveRequestModalOpen(false)}
        onLeaveApplied={fetchLeaveHistory} // Callback to refresh leave history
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

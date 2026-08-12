import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, FileDown } from "lucide-react";
import axios from "../../../axiosConfig";
import { useToast } from "./Toast";
import { format } from "date-fns";
import { utils, writeFile } from "xlsx"; // For Excel export

export default function SupremeLeavesReportSection({ staffList = [] }) {
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedLeaveId, setExpandedLeaveId] = useState(null);
  const { pushToast } = useToast();

  const fetchAllLeaveRequests = async () => {
    setLoading(true);
    try {
      const response = await axios.get("/leaves/all");
      setLeaves(response.data);
    } catch (error) {
      pushToast({
        title: "Error fetching leave requests",
        message:
          error.response?.data?.message || "Could not fetch leave requests.",
        intent: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  const updateLeaveStatus = async (leaveId, status) => {
    try {
      await axios.put(`/leaves/${leaveId}`, { status });
      pushToast({
        title: "Leave Status Updated",
        message: `Leave request ${status}ed successfully.`,
        intent: "success",
      });
      fetchAllLeaveRequests(); // Refresh the list
    } catch (error) {
      pushToast({
        title: "Error updating leave status",
        message:
          error.response?.data?.message || "Could not update leave status.",
        intent: "error",
      });
    }
  };

  useEffect(() => {
    fetchAllLeaveRequests();
  }, []);

  const handleExport = () => {
    const dataToExport = leaves.map((leave) => {
      const staffMember = staffList.find((s) => s._id === leave.user?._id);
      return {
        "Applicant Name": staffMember ? staffMember.name : "Unknown",
        "Leave Type": leave.leaveType,
        "Applied Date": format(new Date(leave.createdAt), "yyyy-MM-dd"),
        "Start Date": format(new Date(leave.startDate), "yyyy-MM-dd"),
        "End Date": format(new Date(leave.endDate), "yyyy-MM-dd"),
        Reason: leave.reason,
        Comment: leave.comment || "N/A",
        Status: leave.status,
        "Document URL": leave.documentUrl || "N/A",
      };
    });

    const ws = utils.json_to_sheet(dataToExport);
    const wb = utils.book_new();
    utils.book_append_sheet(wb, ws, "Leave Report");
    writeFile(wb, `Leave-Report-${format(new Date(), "yyyy-MM-dd")}.xlsx`);
  };

  if (loading) {
    return (
      <div className="text-center py-8">
        <p className="text-gray-500">Loading leave requests...</p>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 }}
      className="space-y-6"
    >
      <div className="flex justify-between items-center bg-white rounded-2xl p-5 shadow-sm border">
        <div>
          <h3 className="text-xl font-bold text-slate-800">
            Leave Requests Overview
          </h3>
          <p className="text-sm text-slate-500 mt-1">
            Review and manage all staff leave requests.
          </p>
        </div>
        <button
          onClick={handleExport}
          className="px-4 py-3 bg-indigo-600 text-white rounded-lg flex items-center gap-2 hover:bg-indigo-700 transition-all"
        >
          <FileDown className="w-4 h-4" />
          <span>Export to Excel</span>
        </button>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th
                  scope="col"
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                >
                  Applicant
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
                  Dates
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
                  Status
                </th>
                <th
                  scope="col"
                  className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider"
                >
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {leaves.length > 0 ?
                leaves.map((leave) => (
                  <React.Fragment key={leave._id}>
                    <tr
                      onClick={() =>
                        setExpandedLeaveId(
                          expandedLeaveId === leave._id ? null : leave._id,
                        )
                      }
                      className="border-b border-slate-200 hover:bg-slate-50 cursor-pointer transition-colors"
                    >
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {leave.user ? leave.user.name : "Unknown"}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 capitalize">
                        {leave.leaveType}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {format(new Date(leave.startDate), "yyyy-MM-dd")} to{" "}
                        {format(new Date(leave.endDate), "yyyy-MM-dd")}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {leave.reason}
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
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <ChevronDown
                          className={`w-5 h-5 text-slate-400 transition-transform inline-block ${
                            expandedLeaveId === leave._id ? "rotate-180" : ""
                          }`}
                        />
                      </td>
                    </tr>
                    {expandedLeaveId === leave._id && (
                      <tr className="bg-gray-50">
                        <td colSpan="6" className="p-4">
                          <div className="space-y-3">
                            <div>
                              <p className="text-xs font-medium text-gray-500">
                                Comment:
                              </p>
                              <p className="text-sm text-gray-900">
                                {leave.comment || "No comment provided."}
                              </p>
                            </div>
                            <div>
                              {/* Placeholder for actual remaining leave counts */}
                              <p className="text-xs font-medium text-gray-500">
                                Applicant Leave Balance:
                              </p>
                              <p className="text-sm text-gray-900">
                                Emergency: N/A, Scheduled: N/A
                              </p>
                            </div>
                            <div className="flex gap-2">
                              {leave.status === "pending" && (
                                <>
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      updateLeaveStatus(leave._id, "approved");
                                    }}
                                    className="px-3 py-1 bg-green-500 text-white rounded-md text-xs hover:bg-green-600 transition"
                                    disabled={loading}
                                  >
                                    Accept
                                  </button>
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      updateLeaveStatus(leave._id, "rejected");
                                    }}
                                    className="px-3 py-1 bg-red-500 text-white rounded-md text-xs hover:bg-red-600 transition"
                                    disabled={loading}
                                  >
                                    Reject
                                  </button>
                                </>
                              )}
                              {leave.leaveType === "emergency" &&
                                leave.status === "approved" &&
                                leave.documentUrl && (
                                  <a
                                    href={leave.documentUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="px-3 py-1 bg-blue-500 text-white rounded-md text-xs hover:bg-blue-600 transition"
                                  >
                                    Open Document
                                  </a>
                                )}
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))
              : <tr>
                  <td colSpan="6" className="p-8 text-center text-slate-500">
                    No leave requests found.
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    </motion.div>
  );
}

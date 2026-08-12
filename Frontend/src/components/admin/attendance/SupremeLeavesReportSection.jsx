import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import axios from "../../../axiosConfig";
import { useToast } from "./Toast";
import LeaveLogRow from "./LeaveLogRow";

export default function SupremeLeavesReportSection({ leaves = [], fetchAllLeaves }) {
  const { pushToast } = useToast();

  const handleUpdateStatus = async (id, status) => {
    try {
      await axios.put(`/leaves/${id}`, { status });
      pushToast({
        title: "Status Updated",
        message: `Leave has been ${status}.`,
        intent: "success",
      });
      window.dispatchEvent(new CustomEvent("leaveStatusUpdated"));
      fetchAllLeaves(); // Refresh the list
    } catch (error) {
      pushToast({
        title: "Error updating status",
        message: error.response?.data?.message || "Could not update status.",
        intent: "error",
      });
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-100 text-slate-600 text-xs uppercase">
              <tr>
                <th className="p-3 text-left">Name</th>
                <th className="p-3 text-left">Type</th>
                <th className="p-3 text-left">Start</th>
                <th className="p-3 text-left">End</th>
                <th className="p-3 text-left">Status</th>
                <th className="p-3 text-right">Details</th>
              </tr>
            </thead>
            <tbody>
              <AnimatePresence>
                {leaves.length > 0 ? (
                  leaves.map((l) => (
                    <LeaveLogRow
                      key={l._id}
                      leave={l}
                      onUpdateStatus={handleUpdateStatus}
                    />
                  ))
                ) : (
                  <tr>
                    <td className="p-4 text-center text-slate-500" colSpan="6">
                      No leave requests.
                    </td>
                  </tr>
                )}
              </AnimatePresence>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

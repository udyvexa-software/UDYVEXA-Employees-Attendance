import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Plus, Trash2 } from "lucide-react";
import axios from "../../../axiosConfig";
import { useToast } from "./Toast";
import { format } from "date-fns";
import IssueHolidayModal from "./IssueHolidayModal";
import DeleteHolidayModal from "./DeleteHolidayModal";

export default function SupremeHolidayReportSection() {
  const [holidays, setHolidays] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isIssueHolidayModalOpen, setIsIssueHolidayModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const { pushToast } = useToast();

  const fetchHolidays = async () => {
    setLoading(true);
    try {
      const res = await axios.get("/holidays");
      setHolidays(res.data || []);
    } catch {
      pushToast({
        title: "Error fetching holidays",
        message: "Could not fetch holidays.",
        intent: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHolidays();
  }, []);

  const handleHolidayIssued = () => {
    setIsIssueHolidayModalOpen(false);
    fetchHolidays();
  };

  const onDeleted = () => {
    pushToast({
      title: "Holiday Deleted",
      message: "The holiday has been successfully deleted.",
      intent: "success",
    });
    fetchHolidays();
  }

  if (loading)
    return (
      <div className="text-center py-8">
        <p className="text-gray-500">Loading holidays...</p>
      </div>
    );

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 }}
      className="space-y-6"
    >
      <div className="flex justify-between items-center bg-white rounded-2xl p-5 shadow-sm border">
        <div>
          <h3 className="text-xl font-bold text-slate-800">Holiday Calendar</h3>
        </div>

        <button
          onClick={() => setIsIssueHolidayModalOpen(true)}
          className="px-4 py-3 bg-indigo-600 text-white rounded-lg flex items-center gap-2 hover:bg-indigo-700 transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Issue Holiday</span>
        </button>
      </div>

      <IssueHolidayModal
        isOpen={isIssueHolidayModalOpen}
        onClose={() => setIsIssueHolidayModalOpen(false)}
        onHolidayIssued={handleHolidayIssued}
      />
      {deleteTarget && (
        <DeleteHolidayModal
            holiday={deleteTarget}
            onClose={() => setDeleteTarget(null)}
            onDeleted={onDeleted}
        />
      )}

      <div className="bg-white rounded-2xl shadow-sm border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th
                  scope="col"
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                >
                  Title
                </th>
                <th
                  scope="col"
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                >
                  Date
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
              {holidays.length > 0 ? (
                holidays.map((holiday) => (
                  <tr key={holiday._id}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {holiday.title}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {format(new Date(holiday.date), "yyyy-MM-dd")}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <button
                        onClick={() => setDeleteTarget(holiday)}
                        className="text-red-600 hover:text-red-900"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="3" className="p-8 text-center text-slate-500">
                    No holidays issued yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </motion.div>
  );
}

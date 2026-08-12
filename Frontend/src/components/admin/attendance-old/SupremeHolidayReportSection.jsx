import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, CalendarDays, X } from "lucide-react";
import axios from "../../../axiosConfig";
import { useToast } from "./Toast";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { format } from "date-fns";

const IssueHolidayModal = ({ isOpen, onClose, onHolidayIssued }) => {
  const { pushToast } = useToast();
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title || !date) {
      pushToast({
        title: "Missing Fields",
        message: "Please provide both title and date for the holiday.",
        intent: "error",
      });
      return;
    }

    setLoading(true);
    try {
      await axios.post("/holidays", { title, date });
      pushToast({
        title: "Holiday Issued",
        message: "New holiday has been successfully issued.",
        intent: "success",
      });
      onHolidayIssued();
      onClose();
      setTitle("");
      setDate(null);
    } catch (error) {
      const errorMessage =
        error.response?.data?.message || "Failed to issue holiday.";
      pushToast({
        title: "Error",
        message: errorMessage,
        intent: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center p-4 z-50"
          onClick={onClose}
        >
          <motion.div
            initial={{ y: -50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -50, opacity: 0 }}
            className="bg-white rounded-lg shadow-xl w-full max-w-md p-6 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={onClose}
              className="absolute top-3 right-3 text-gray-400 hover:text-gray-600"
            >
              <X size={20} />
            </button>
            <h2 className="text-2xl font-bold text-gray-800 mb-6 text-center">
              Issue New Holiday
            </h2>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="title"
                  className="block text-sm font-medium text-gray-700"
                >
                  Holiday Title
                </label>
                <input
                  type="text"
                  id="title"
                  className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="date"
                  className="block text-sm font-medium text-gray-700"
                >
                  Date
                </label>
                <DatePicker
                  selected={date}
                  onChange={(d) => setDate(d)}
                  dateFormat="yyyy/MM/dd"
                  className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md"
                  placeholderText="Select holiday date"
                  required
                />
              </div>

              <button
                type="submit"
                className="w-full bg-indigo-600 text-white py-2 px-4 rounded-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50"
                disabled={loading}
              >
                {loading ? "Issuing..." : "Issue Holiday"}
              </button>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default function SupremeHolidayReportSection() {
  const [holidays, setHolidays] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isIssueHolidayModalOpen, setIsIssueHolidayModalOpen] = useState(false);
  const { pushToast } = useToast();

  const fetchHolidays = async () => {
    setLoading(true);
    try {
      const response = await axios.get("/holidays");
      setHolidays(response.data);
    } catch (error) {
      pushToast({
        title: "Error fetching holidays",
        message: error.response?.data?.message || "Could not fetch holidays.",
        intent: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHolidays();
  }, []);

  if (loading) {
    return (
      <div className="text-center py-8">
        <p className="text-gray-500">Loading holidays...</p>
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
            Holiday Management
          </h3>
          <p className="text-sm text-slate-500 mt-1">
            View and issue company holidays.
          </p>
        </div>
        <button
          onClick={() => setIsIssueHolidayModalOpen(true)}
          className="px-4 py-3 bg-indigo-600 text-white rounded-lg flex items-center gap-2 hover:bg-indigo-700 transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Issue Holiday</span>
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
                  Title
                </th>
                <th
                  scope="col"
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                >
                  Date
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {holidays.length > 0 ?
                holidays.map((holiday) => (
                  <tr key={holiday._id}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {holiday.title}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {format(new Date(holiday.date), "yyyy-MM-dd")}
                    </td>
                  </tr>
                ))
              : <tr>
                  <td colSpan="2" className="p-8 text-center text-slate-500">
                    No holidays issued yet.
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>

      <IssueHolidayModal
        isOpen={isIssueHolidayModalOpen}
        onClose={() => setIsIssueHolidayModalOpen(false)}
        onHolidayIssued={fetchHolidays}
      />
    </motion.div>
  );
}

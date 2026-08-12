import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import axios from "../../../axiosConfig";
import { useToast } from "./Toast";
import { format } from "date-fns";

export default function HolidayReportSection({ setShowHolidaysReport }) {
  const [holidays, setHolidays] = useState([]);
  const { pushToast } = useToast();

  const fetchHolidays = async () => {
    try {
      const response = await axios.get("/holidays/desc");
      setHolidays(response.data);
    } catch (error) {
      pushToast({
        title: "Error fetching holidays",
        message:
          error.response?.data?.message || "Could not fetch holidays.",
        intent: "error",
      });
    }
  };

  useEffect(() => {
    fetchHolidays();
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: 0.1 }}
      className="lg:col-span-3 space-y-6"
    >
      <div className="flex justify-between items-center mb-4">
        <button
          onClick={() => setShowHolidaysReport(false)}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gray-100 text-gray-800 font-semibold border border-gray-200 hover:bg-gray-200 transition"
        >
          <ArrowLeft size={16} /> Back to Attendance
        </button>
      </div>

      <h2 className="text-2xl font-bold text-slate-800 mb-4">Holidays Report</h2>

      <div className="bg-white rounded-2xl shadow-sm border p-4 sm:p-6">
        <h3 className="font-semibold text-lg text-slate-800 mb-4">
          Holiday List
        </h3>
        {holidays.length > 0 ? (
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
                {holidays.map((holiday) => (
                  <tr key={holiday._id}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {holiday.title}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {format(new Date(holiday.date), "yyyy-MM-dd")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-center text-gray-500">No holidays found.</p>
        )}
      </div>
    </motion.div>
  );
}

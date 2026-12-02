import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import axios from "../../../axiosConfig";
import { Calendar } from "lucide-react";
import { useToast } from "./Toast";

export default function IssueHolidayModal({
  isOpen,
  onClose,
  onHolidayIssued,
}) {
  const { pushToast } = useToast();
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const reset = () => {
    setTitle("");
    setDate("");
  };

  const handleSubmit = async () => {
    if (submitting) return;
    if (!title.trim() || !date) {
      pushToast({
        title: "Missing fields",
        message: "Please provide holiday name & date.",
        intent: "warning",
      });
      return;
    }

    setSubmitting(true);
    try {
      await axios.post("/holidays", { title, date });

      pushToast({
        title: "Holiday Issued",
        message: `"${title}" added successfully`,
        intent: "success",
      });

      reset();
      onClose();
      onHolidayIssued?.();
    } catch (err) {
      const apiMsg = err.response?.data?.message;
      const apiDetail = err.response?.data?.error;
      const displayMsg =
        apiMsg && apiMsg !== "Error creating holiday"
          ? apiMsg
          : apiDetail || apiMsg || "Could not add holiday";
      pushToast({
        title: "Failed",
        message: displayMsg,
        intent: "error",
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        <motion.div
          className="bg-white rounded-2xl p-6 shadow-xl w-full max-w-md space-y-5 border"
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
        >
          <h3 className="text-xl font-bold text-slate-800">Issue Holiday</h3>

          <div className="space-y-4">
            <div>
              <label className="block text-sm mb-1 font-medium text-slate-600">
                Holiday Title
              </label>
              <input
                type="text"
                placeholder="e.g. Republic Day"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-sm mb-1 font-medium text-slate-600">
                Date
              </label>
              <div className="flex items-center border rounded-lg px-3 py-2">
                <Calendar className="w-4 h-4 text-slate-400" />
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="bg-transparent outline-none ml-2 text-sm w-full"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <button
              onClick={() => {
                reset();
                onClose();
              }}
              className="px-4 py-2 rounded-lg border text-slate-700 hover:bg-slate-100"
            >
              Cancel
            </button>

            <button
              onClick={handleSubmit}
              disabled={submitting}
              className="px-4 py-2 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {submitting ? "Issuing..." : "Issue"}
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

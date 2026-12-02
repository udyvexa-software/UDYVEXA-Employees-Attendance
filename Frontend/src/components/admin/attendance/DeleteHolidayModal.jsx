import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import axios from "../../../axiosConfig";
import { Trash2, XCircle } from "lucide-react";
import { useToast } from "./Toast";

const DeleteHolidayModal = ({ holiday, onClose, onDeleted }) => {
  const [deleting, setDeleting] = useState(false);
  const { pushToast } = useToast();

  const handleDelete = async () => {
    const holidayId = holiday?._id || holiday?.id;
    if (!holidayId) return;
    try {
      setDeleting(true);
      await axios.delete(`/holidays/${holidayId}`);
      onDeleted();
      onClose();
    } catch (err) {
      console.error("❌ Delete failed:", err);
      pushToast({
        title: "Delete Failed",
        message: err.response?.data?.message || "Failed to delete holiday.",
        intent: "error",
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        <motion.div
          className="relative bg-white rounded-2xl p-8 w-full max-w-md text-center shadow-xl"
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.8, opacity: 0 }}
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 cursor-pointer"
          >
            <XCircle className="w-5 h-5" />
          </button>
          <Trash2 className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-red-600 mb-2">
            Confirm Delete
          </h3>
          <p className="text-slate-600 mb-6">
            Are you sure you want to delete{" "}
            <span className="font-medium text-indigo-600">{holiday.title}</span>?
          </p>
          <div className="flex justify-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 rounded-lg border border-slate-300 hover:bg-slate-100 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={handleDelete}
              className="px-5 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700 transition cursor-pointer disabled:opacity-60"
            >
              {deleting ? "Deleting..." : "Delete"}
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default DeleteHolidayModal;

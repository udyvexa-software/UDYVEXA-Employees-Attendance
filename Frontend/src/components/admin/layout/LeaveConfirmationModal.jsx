// src/components/admin/layout/LeaveConfirmationModal.jsx
import React from "react";
import { motion, AnimatePresence } from "framer-motion";

/**
 * LeaveConfirmationModal
 *
 * Props:
 * - open (bool)
 * - onConfirm (fn)
 * - onCancel (fn)
 */
export default function LeaveConfirmationModal({ open, onConfirm, onCancel }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/30"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            transition={{ type: "spring", damping: 18, stiffness: 260 }}
            className="bg-white rounded-2xl p-6 shadow-2xl max-w-md w-[92%] text-center"
          >
            <h3 className="text-lg font-semibold text-slate-800 mb-2">
              Confirm Leave
            </h3>
            <p className="text-sm text-slate-600 mb-6">
              Are you sure you want to apply leave for today? This will disable
              clock in/out for today.
            </p>

            <div className="flex gap-3 justify-center">
              <button
                onClick={onCancel}
                className="px-4 py-2 rounded-md bg-slate-100 hover:bg-slate-200"
              >
                Cancel
              </button>
              <button
                onClick={onConfirm}
                className="px-4 py-2 rounded-md bg-red-600 text-white hover:bg-red-700"
              >
                Confirm Leave
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

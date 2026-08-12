// ReasonModal.jsx
import React, { useState } from "react";
import { motion } from "framer-motion";

export default function ReasonModal({ type = "LEAVE", onClose, onSubmit }) {
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setLoading(true);
    try {
      await onSubmit(reason);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <motion.div
        initial={{ scale: 0.98, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="relative bg-white rounded-xl p-6 w-full max-w-md z-10 shadow-lg"
      >
        <h3 className="text-lg font-semibold">Provide a reason</h3>
        <p className="text-sm text-slate-500 mt-1">
          We need a short reason for {type}
        </p>

        <textarea
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          rows={4}
          className="mt-4 w-full rounded-md border p-2 text-sm"
          placeholder="e.g. Traffic, Client meeting, Sick, etc."
        />

        <div className="mt-4 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-md bg-slate-100"
          >
            Cancel
          </button>
          <button
            onClick={submit}
            disabled={loading}
            className="px-4 py-2 rounded-md bg-indigo-600 text-white"
          >
            {loading ? "Saving..." : "Submit"}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

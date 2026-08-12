// src/components/admin/layout/AttendanceCelebration.jsx
import React, { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import confetti from "canvas-confetti";

/**
 * A small modal that shows confetti and a success message when clocking in/out.
 *
 * Props:
 * - open: boolean
 * - onClose: function
 * - label: "Clocked In" | "Clocked Out" (string)
 */
export default function AttendanceCelebration({
  open,
  onClose,
  label = "Clocked In",
}) {
  useEffect(() => {
    if (!open) return;
    const duration = 1200;
    const end = Date.now() + duration;
    (function frame() {
      confetti({
        particleCount: 8,
        startVelocity: 30,
        spread: 100,
        origin: { x: Math.random(), y: Math.random() - 0.2 },
        colors: ["#7c3aed", "#8b5cf6", "#a78bfa"],
      });
      if (Date.now() < end) requestAnimationFrame(frame);
    })();

    const t = setTimeout(() => {
      onClose?.();
    }, 1500);

    return () => clearTimeout(t);
  }, [open, onClose]);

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
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            transition={{ type: "spring", stiffness: 300 }}
            className="bg-white rounded-2xl p-8 shadow-2xl text-center max-w-sm w-[90%]"
          >
            <div className="text-indigo-600 font-bold text-lg mb-2">
              {label}
            </div>
            <div className="text-slate-600 mb-4">
              Your attendance has been recorded.
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

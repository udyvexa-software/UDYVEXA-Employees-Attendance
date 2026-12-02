import React, { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import confetti from "canvas-confetti";

const WelcomePopup = ({ show, onClose, role, adminName }) => {
  useEffect(() => {
    if (show) {
      const duration = 2 * 1000;
      const end = Date.now() + duration;
      (function frame() {
        confetti({
          particleCount: 15,
          startVelocity: 20,
          spread: 120,
          origin: { x: Math.random(), y: Math.random() - 0.2 },
          colors: ["#7c3aed", "#8b5cf6", "#a78bfa"],
        });
        if (Date.now() < end) requestAnimationFrame(frame);
      })();
    }
  }, [show]);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50"
        >
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.8, opacity: 0 }}
            transition={{ type: "spring", duration: 0.5 }}
            className="bg-white rounded-2xl shadow-2xl p-8 text-center max-w-sm"
          >
            <h2 className="text-2xl font-bold text-indigo-700 mb-2">
              Welcome {adminName || (role?.toLowerCase() === "supreme" ? "Supreme Admin" : "Admin")} 🎉
            </h2>
            <p className="text-slate-600 mb-6">
              You have successfully logged in to UDYVEXA Admin Portal.
            </p>
            <button
              onClick={onClose}
              className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition"
            >
              Continue
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default WelcomePopup;

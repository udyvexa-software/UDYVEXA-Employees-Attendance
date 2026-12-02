/* eslint-disable react-refresh/only-export-components */
// Toast.jsx
import React, { createContext, useContext, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

const ToastContext = createContext(null);
export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside <ToastProvider>");
  return ctx;
};

export default function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const pushToast = (t) => {
    const id = Date.now() + Math.random();
    setToasts((s) => [...s, { id, ...t }]);
    setTimeout(() => setToasts((s) => s.filter((x) => x.id !== id)), 4500);
  };
  const remove = (id) => setToasts((s) => s.filter((x) => x.id !== id));

  return (
    <ToastContext.Provider value={{ pushToast }}>
      {children}
      <div className="fixed top-6 right-6 z-50 flex flex-col gap-3">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 16 }}
              className={`max-w-sm w-full rounded-lg shadow p-3 border ${
                t.intent === "success"
                  ? "bg-emerald-50 border-emerald-200"
                  : t.intent === "error"
                  ? "bg-rose-50 border-rose-200"
                  : "bg-white border-slate-100"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="font-medium text-sm">{t.title}</div>
                  <div className="text-xs text-slate-600 mt-1">{t.message}</div>
                </div>
                <button
                  onClick={() => remove(t.id)}
                  className="text-xs text-slate-400"
                >
                  Close
                </button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

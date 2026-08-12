import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, FileJson, Edit } from "lucide-react";

export default function AddDataSelectionModal({
  isOpen,
  onClose,
  onSelectJson,
  onSelectFields,
}) {
  if (!isOpen) {
    return null;
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 sm:p-6 overflow-y-auto"
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-200 my-auto"
          >
            {/* HEADER */}
            <div className="flex justify-between items-center px-6 py-4 border-b border-slate-200 bg-slate-50/50">
              <div>
                <h3 className="text-lg font-bold text-slate-800">
                  Add Institute / College Data
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">Select your preferred data entry method</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-6 grid grid-cols-2 gap-4">
              <button
                type="button"
                onClick={onSelectJson}
                className="flex flex-col items-center justify-center p-6 bg-indigo-50/70 border border-indigo-200 text-indigo-700 rounded-xl hover:bg-indigo-100/80 transition-all group"
              >
                <div className="p-3 bg-indigo-100 rounded-xl mb-3 group-hover:scale-110 transition-transform">
                  <FileJson size={28} className="text-indigo-600" />
                </div>
                <span className="font-bold text-sm">Upload JSON</span>
                <span className="text-[11px] text-indigo-500 mt-1 text-center">Batch import file</span>
              </button>
              <button
                type="button"
                onClick={onSelectFields}
                className="flex flex-col items-center justify-center p-6 bg-emerald-50/70 border border-emerald-200 text-emerald-700 rounded-xl hover:bg-emerald-100/80 transition-all group"
              >
                <div className="p-3 bg-emerald-100 rounded-xl mb-3 group-hover:scale-110 transition-transform">
                  <Edit size={28} className="text-emerald-600" />
                </div>
                <span className="font-bold text-sm">Enter Fields</span>
                <span className="text-[11px] text-emerald-500 mt-1 text-center">Manual step-by-step</span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

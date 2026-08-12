import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Save, Check } from "lucide-react";
import Editor from "@monaco-editor/react";

export default function UploadJsonModal({ isOpen, onClose, onSave, title }) {
  const [jsonText, setJsonText] = useState("{}");
  const [error, setError] = useState(null);

  const handleSave = () => {
    try {
      const parsed = JSON.parse(jsonText);

      if (parsed._id) delete parsed._id;

      onSave(parsed);
      setJsonText("{}");
      setError(null);
    } catch (e) {
      setError("Invalid JSON format");
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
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
          className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-200 my-auto flex flex-col max-h-[90vh]"
        >
          {/* HEADER */}
          <div className="flex justify-between items-center px-6 py-4 border-b border-slate-200 bg-slate-50/50 shrink-0">
            <div>
              <h3 className="text-xl font-bold text-slate-800">{title || "Upload JSON Data"}</h3>
              <p className="text-xs text-slate-500 mt-0.5">Paste or edit raw JSON document object</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* BODY */}
          <div className="p-6 flex-1 overflow-hidden flex flex-col">
            <div className="border border-slate-300 rounded-xl overflow-hidden shadow-xs flex-1">
              <Editor
                height="55vh"
                defaultLanguage="json"
                value={jsonText}
                theme="vs-dark"
                onChange={(value) => setJsonText(value || "{}")}
                options={{
                  fontSize: 14,
                  minimap: { enabled: false },
                  formatOnPaste: true,
                  formatOnType: true,
                  automaticLayout: true,
                }}
              />
            </div>

            {error && <p className="text-red-500 text-xs font-semibold mt-2">{error}</p>}
          </div>

          {/* FOOTER */}
          <div className="flex justify-end gap-3 px-6 py-4 border-t border-slate-200 bg-slate-50/50 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-semibold hover:bg-slate-50 transition-colors shadow-xs"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-5 py-2 bg-indigo-600 text-white rounded-lg text-sm font-semibold hover:bg-indigo-700 transition-colors shadow-sm flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" /> Save JSON Data
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

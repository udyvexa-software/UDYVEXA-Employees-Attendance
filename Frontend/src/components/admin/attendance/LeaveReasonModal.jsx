import React from "react";
import { X } from "lucide-react";

export default function LeaveReasonModal({ label, text, onClose }) {
  return (
    <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-lg w-[400px] p-5 space-y-3">
        <div className="flex justify-between items-center">
          <p className="font-semibold text-slate-800 text-sm">{label}</p>
          <button onClick={onClose}>
            <X className="w-4 h-4 text-slate-600" />
          </button>
        </div>
        <div className="text-sm whitespace-pre-wrap text-slate-700">{text}</div>
        <div className="text-right">
          <button
            className="px-3 py-1 text-xs bg-slate-200 rounded-md"
            onClick={onClose}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

// StatusBadge.jsx
import React from "react";

export default function StatusBadge({ status }) {
  const s = (status || "—").toString();
  const map = {
    Present: "bg-emerald-100 text-emerald-700",
    Leave: "bg-yellow-50 text-yellow-700",
    Absent: "bg-rose-50 text-rose-700",
    Late: "bg-amber-50 text-amber-700",
    "—": "bg-slate-100 text-slate-600",
  };
  const cls = map[s] || "bg-slate-100 text-slate-700";
  return (
    <div
      className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${cls}`}
    >
      {s}
    </div>
  );
}

import React from "react";

const COLORS = {
  Present: "bg-emerald-100 text-emerald-800 border border-emerald-200/50",
  Leave: "bg-sky-100 text-[#018ffc] border border-sky-200/50",
  Late: "bg-amber-100 text-amber-800 border border-amber-200/50",
  Early: "bg-orange-100 text-orange-800 border border-orange-200/50",
  Absent: "bg-rose-100 text-rose-800 border border-rose-200/50",
};

export default function StatusBadge({ status }) {
  const normStatus = status || "Present";
  return (
    <span
      className={`inline-flex items-center px-3 py-0.5 rounded-full text-xs font-semibold shadow-2xs ${
        COLORS[normStatus] || "bg-slate-100 text-slate-700 border border-slate-200/60"
      }`}
    >
      {normStatus}
    </span>
  );
}

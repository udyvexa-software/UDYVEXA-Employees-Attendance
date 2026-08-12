import React from "react";

const COLORS = {
  Present: "bg-green-100 text-green-700",
  Leave: "bg-red-100 text-red-700",
  Late: "bg-yellow-100 text-yellow-700",
  Early: "bg-orange-100 text-orange-700",
  Absent: "bg-slate-200 text-slate-600",
};

export default function StatusBadge({ status }) {
  return (
    <span
      className={`px-2 py-[3px] rounded-full text-xs font-medium ${
        COLORS[status] || "bg-slate-100 text-slate-600"
      }`}
    >
      {status || "—"}
    </span>
  );
}

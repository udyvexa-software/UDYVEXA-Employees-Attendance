import React from "react";

export default function HeatmapMini({ logs = [] }) {
  if (!logs.length) return null;

  const cell = (color, key) => (
    <div key={key} className={`w-3 h-3 rounded-sm ${color}`} style={{ margin: 1 }}></div>
  );

  return (
    <div className="bg-white border rounded-xl shadow-sm p-4">
      <p className="text-xs font-medium mb-2 text-slate-600">Monthly Heatmap</p>
      <div className="flex flex-wrap w-[140px]">
        {logs.map((r, i) =>
          cell(
            r.flags?.includes("Leave") ? "bg-red-300"
            : r.flags?.includes("Late") ? "bg-yellow-300"
            : r.flags?.includes("Early") ? "bg-orange-300"
            : "bg-green-300",
            i,
          ),
        )}
      </div>
    </div>
  );
}

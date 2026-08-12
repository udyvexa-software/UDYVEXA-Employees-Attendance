// LogsTable.jsx
import React from "react";
import { motion } from "framer-motion";

export default function LogsTable({ logs = [], maxItems = 3 }) {
  const items = (logs || []).slice(0, maxItems);

  if (!items.length) {
    return <div className="text-sm text-slate-500">No logs yet for today</div>;
  }

  return (
    <div className="overflow-hidden border rounded-xl bg-white">
      <table className="w-full text-sm">
        <thead className="bg-slate-50 text-slate-600">
          <tr>
            <th className="p-3 text-left font-medium w-24">Type</th>
            <th className="p-3 text-left font-medium w-36">Date</th>
            <th className="p-3 text-left font-medium w-28">Time</th>
            <th className="p-3 text-left font-medium">Reason</th>
          </tr>
        </thead>

        <tbody>
          {items.map((l, i) => {
            const { date, time } = formatDateTimeIST(l.timestamp);
            return (
              <motion.tr
                key={i}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
                className="border-t last:border-b hover:bg-slate-50"
              >
                <td className="p-3 font-medium">{l.type}</td>
                <td className="p-3">{date}</td>
                <td className="p-3">{time}</td>
                <td className="p-3 text-slate-600">
                  {l.reason || <span className="text-slate-400">—</span>}
                </td>
              </motion.tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function formatDateTimeIST(iso) {
  if (!iso) return { date: "—", time: "—" };
  try {
    const d = new Date(iso);
    const fmtDate = new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(d);
    const fmtTime = new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      minute: "2-digit",
    }).format(d);
    return { date: fmtDate, time: fmtTime };
  } catch {
    return { date: "—", time: "—" };
  }
}

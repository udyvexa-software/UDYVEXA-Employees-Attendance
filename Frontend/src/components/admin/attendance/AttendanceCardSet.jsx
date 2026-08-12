import React from "react";
import { Clock, CheckCircle, MinusCircle, LogOut } from "lucide-react";

export default function AttendanceCardSet({ summary }) {
  if (!summary) return null;

  const cards = [
    {
      label: "Present Days",
      value: summary.present,
      icon: CheckCircle,
      color: "text-green-600",
    },
    {
      label: "Leave Days",
      value: summary.leave,
      icon: MinusCircle,
      color: "text-red-600",
    },
    {
      label: "Late Logins",
      value: summary.late,
      icon: Clock,
      color: "text-yellow-600",
    },
    {
      label: "Early Logouts",
      value: summary.early,
      icon: LogOut,
      color: "text-orange-600",
    },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      {cards.map((c, i) => (
        <div
          key={i}
          className="bg-white rounded-xl shadow-sm border p-4 flex items-center gap-3 hover:shadow-md transition"
        >
          <c.icon className={`w-5 h-5 ${c.color}`} />
          <div>
            <p className="text-xs text-slate-500">{c.label}</p>
            <p className="text-lg font-semibold text-slate-800">{c.value}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

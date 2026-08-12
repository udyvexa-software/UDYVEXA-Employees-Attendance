import React, { useState, useMemo } from "react";
import { ChevronDown } from "lucide-react";
import { calculateSummary } from "./calculateSummary";
import { safeDate } from "./normalizeTimestamp";
import StatusBadge from "./StatusBadge";

export default function DailyLogRow({ dailyLog, isAllStaff, staffList }) {
  const [isOpen, setIsOpen] = useState(false);

  const summary = useMemo(() => calculateSummary(dailyLog), [dailyLog]);

  const staffMember =
    isAllStaff && dailyLog.adminId ?
      staffList.find((s) => s._id === dailyLog.adminId._id)
    : null;

  return (
    <>
      <tr
        onClick={() => setIsOpen(!isOpen)}
        className="border-b border-slate-200 hover:bg-slate-50 cursor-pointer transition-colors"
      >
        {isAllStaff && (
          <td className="p-4 font-medium text-slate-800">
            {staffMember ? staffMember.name : "Unknown"}
          </td>
        )}
        <td className="p-4 font-medium text-slate-800">{dailyLog.date}</td>
        <td className="p-4">
          <StatusBadge status={summary.status} />
        </td>
        <td className="p-4 text-slate-600">
          {summary.clockIn ?
            summary.clockIn.toLocaleTimeString("en-IN", {
              timeZone: "Asia/Kolkata",
            })
          : "—"}
        </td>
        <td className="p-4 text-slate-600">
          {summary.clockOut ?
            summary.clockOut.toLocaleTimeString("en-IN", {
              timeZone: "Asia/Kolkata",
            })
          : "—"}
        </td>
        <td className="p-4 font-medium text-slate-800">
          {summary.totalHours.toFixed(2)} hrs
        </td>
        <td className="p-4 text-right">
          <ChevronDown
            className={`w-5 h-5 text-slate-400 transition-transform ${
              isOpen ? "rotate-180" : ""
            }`}
          />
        </td>
      </tr>

      {isOpen && (
        <tr className="bg-slate-50">
          <td colSpan={isAllStaff ? 7 : 6} className="p-4">
            <div className="space-y-3">
              {[...dailyLog.logs]
                .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
                .map((log, i) => (
                  <div
                    key={i}
                    className="flex flex-col gap-1 p-3 border rounded-lg bg-white shadow-sm"
                  >
                    <div className="flex justify-between text-sm">
                      <span
                        className={`font-semibold ${
                          log.type === "IN" ? "text-green-600" : "text-red-600"
                        }`}
                      >
                        {log.type}
                      </span>
                      <span className="text-slate-600">
                        {safeDate(log.timestamp)?.toLocaleString("en-IN", {
                          timeZone: "Asia/Kolkata",
                        })}
                      </span>
                    </div>
                    {log.reason && (
                      <div className="text-xs text-slate-600 italic break-words">
                        {log.reason}
                      </div>
                    )}
                  </div>
                ))}
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

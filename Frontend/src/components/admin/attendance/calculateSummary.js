import { safeDate } from "./normalizeTimestamp";

const getTodayIST = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

export function calculateSummary(dailyLog) {
  const { logs, flags, status: rawStatus, date } = dailyLog || {};
  const normalizedStatus = String(rawStatus || "").toLowerCase();
  const safeLogs = Array.isArray(logs) ? logs : [];

  if (normalizedStatus === "leave" || flags?.includes("Leave") || safeLogs.some((l) => l.type === "LEAVE")) {
    return { status: "Leave", clockIn: null, clockOut: null, totalHours: 0, isInProgress: false };
  }

  if (normalizedStatus === "absent" || safeLogs.length === 0) {
    return { status: "Absent", clockIn: null, clockOut: null, totalHours: 0, isInProgress: false };
  }

  let status = "Present";
  if (flags?.includes("Late")) status = "Late";
  else if (flags?.includes("Early")) status = "Early";

  const ins = safeLogs
    .filter((l) => l.type === "IN" && safeDate(l.timestamp))
    .sort((a, b) => safeDate(a.timestamp) - safeDate(b.timestamp));
  const outs = safeLogs
    .filter((l) => l.type === "OUT" && safeDate(l.timestamp))
    .sort((a, b) => safeDate(a.timestamp) - safeDate(b.timestamp));

  const clockIn = ins.length ? safeDate(ins[0].timestamp) : null;
  const clockOut = outs.length ? safeDate(outs[outs.length - 1].timestamp) : null;

  const isInProgress = Boolean(clockIn && !clockOut && date === getTodayIST());
  let totalHours = 0;
  if (clockIn && clockOut) {
    totalHours = Math.max(0, (clockOut.getTime() - clockIn.getTime()) / (1000 * 60 * 60));
  } else if (isInProgress) {
    totalHours = Math.max(0, (Date.now() - clockIn.getTime()) / (1000 * 60 * 60));
  }

  return { status, clockIn, clockOut, totalHours, isInProgress };
}

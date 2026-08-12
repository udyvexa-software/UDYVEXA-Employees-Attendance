export function calculateSummary(dailyLog) {
  const { logs, flags } = dailyLog;

  if (!logs || logs.length === 0) {
    return { status: "Absent", clockIn: null, clockOut: null, totalHours: 0 };
  }

  let status = "Present";
  if (flags?.includes("Leave")) status = "Leave";
  else if (flags?.includes("Late")) status = "Late";
  else if (flags?.includes("Early")) status = "Early";

  if (status === "Leave") {
    return { status: "Leave", clockIn: null, clockOut: null, totalHours: 0 };
  }

  const ins = logs
    .filter((l) => l.type === "IN")
    .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
  const outs = logs
    .filter((l) => l.type === "OUT")
    .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

  const clockIn = ins.length ? new Date(ins[0].timestamp) : null;
  const clockOut =
    outs.length ? new Date(outs[outs.length - 1].timestamp) : null;

  let totalHours = 0;
  if (clockIn && clockOut) {
    totalHours = (clockOut - clockIn) / (1000 * 60 * 60);
  }

  return { status, clockIn, clockOut, totalHours };
}

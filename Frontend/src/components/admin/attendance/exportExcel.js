import axios from "../../../axiosConfig";
import { utils, writeFile } from "xlsx";
import { calculateSummary } from "./calculateSummary";
import { isTimeBefore } from "./dateHelpers";
import { safeDate } from "./normalizeTimestamp";

const getTodayIST = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

const formatDateDMY = (dateStr) => {
  const parts = String(dateStr || "").split("-");
  return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : String(dateStr || "");
};

const formatDateSlugDMY = (dateStr) => {
  const parts = String(dateStr || "").split("-");
  return parts.length === 3 ? `${parts[2]}-${parts[1]}-${parts[0]}` : String(dateStr || "");
};

// -------- FETCH ATTENDANCE RANGE DATA (LIVE FROM BACKEND) --------
async function fetchFullRange({ fromDate, toDate, month, selected, workMode }) {
  const params = new URLSearchParams();
  if (fromDate && toDate) {
    params.append("fromDate", fromDate);
    params.append("toDate", toDate);
  } else if (month) {
    params.append("month", month);
  }
  if (selected && selected !== "all") params.append("adminId", selected);
  if (workMode && workMode !== "all") params.append("workMode", workMode);

  const res = await axios.get(`/attendance/export-full?${params.toString()}`);
  return {
    logs: res.data?.logs || [],
    summary: Array.isArray(res.data?.summary) ? res.data.summary : null,
    meta: res.data?.meta || {},
  };
}

export default async function exportFullExcel({
  fromDate = "",
  toDate = "",
  month = "",
  staffList = [],
  selected,
  selectedOption,
  workMode = "all",
}) {
  const { logs, summary: backendSummary, meta } = await fetchFullRange({
    fromDate,
    toDate,
    month,
    selected,
    workMode,
  });

  if ((!logs || logs.length === 0) && (!backendSummary || backendSummary.length === 0)) {
    alert("No attendance logs found");
    return;
  }

  const resolvedFrom = meta.fromDate || fromDate || "";
  const resolvedTo = meta.toDate || toDate || "";
  const rangeLabel =
    meta.displayRange ||
    (resolvedFrom && resolvedTo
      ? `${formatDateDMY(resolvedFrom)} - ${formatDateDMY(resolvedTo)}`
      : month);

  const todayIST = meta.today || getTodayIST();
  const generatedAtLabel = meta.generatedAt
    ? new Date(meta.generatedAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })
    : new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });

  const getStaffName = (day) => {
    if (!day) return "Staff Member";
    if (day.name && day.name !== "Unknown") return day.name;
    if (day.adminId?.name && day.adminId?.name !== "Unknown") return day.adminId.name;
    const sid = typeof day.adminId === "string" ? day.adminId : day.adminId?._id || day.adminId?.id || day.admin_id;
    if (sid && Array.isArray(staffList)) {
      const s = staffList.find((x) => String(x._id) === String(sid) || String(x.id) === String(sid));
      if (s?.name && s.name !== "Unknown") return s.name;
      if (s?.email) return s.email;
    }
    return day.adminId?.email || "Staff Member";
  };

  const getRole = (id, fallbackRole) => {
    if (fallbackRole) return fallbackRole;
    const s = staffList.find((x) => String(x._id) === String(id) || String(x.id) === String(id));
    return s?.role || "Admin";
  };

  // Use authoritative backend real-time summary when available; fallback to local computation
  let summaryList = [];
  if (backendSummary && backendSummary.length > 0) {
    summaryList = backendSummary.map((s) => ({
      adminId: s.adminId,
      name: s.name || "Staff Member",
      role: getRole(s.adminId, s.role),
      totalDays: Number(s.totalDays || 0),
      presentDays: Number(s.presentDays ?? s.present ?? 0),
      wfoDays: Number(s.wfoDays || 0),
      wfhDays: Number(s.wfhDays || 0),
      leave: Number(s.leave || 0),
      late: Number(s.late || 0),
      early: Number(s.early || 0),
      absent: Number(s.absent || 0),
      logoutMissed: Number(s.logoutMissed || 0),
      totalHours: Number(s.totalHours || 0),
    }));
  } else {
    const summaryMap = {};
    logs.forEach((day) => {
      const sid = typeof day.adminId === "string" ? day.adminId : day.adminId?._id || day.adminId?.id || day.admin_id || "unknown";
      if (!sid) return;
      if (!summaryMap[sid]) {
        summaryMap[sid] = {
          adminId: sid,
          name: getStaffName(day),
          role: getRole(sid, day.adminId?.role),
          totalDays: 0,
          presentDays: 0,
          wfoDays: 0,
          wfhDays: 0,
          leave: 0,
          late: 0,
          early: 0,
          absent: 0,
          logoutMissed: 0,
          totalHours: 0,
        };
      }

      summaryMap[sid].totalDays++;
      const sum = calculateSummary(day);
      const dayLogs = Array.isArray(day.logs) ? day.logs : [];
      const inLogs = dayLogs
        .filter((l) => l.type === "IN" && safeDate(l.timestamp))
        .sort((a, b) => safeDate(a.timestamp) - safeDate(b.timestamp));
      const outLogs = dayLogs
        .filter((l) => l.type === "OUT" && safeDate(l.timestamp))
        .sort((a, b) => safeDate(a.timestamp) - safeDate(b.timestamp));
      const dayWorkMode = day.workMode || inLogs[0]?.workMode || "WFO";

      if (sum.status === "Leave") {
        summaryMap[sid].leave++;
      } else if (sum.status === "Absent") {
        summaryMap[sid].absent++;
      } else {
        summaryMap[sid].presentDays++;
        if (dayWorkMode === "WFO") summaryMap[sid].wfoDays++;
        else if (dayWorkMode === "WFH") summaryMap[sid].wfhDays++;

        const firstIn = inLogs.length > 0 ? safeDate(inLogs[0].timestamp) : null;
        const lastOut = outLogs.length > 0 ? safeDate(outLogs[outLogs.length - 1].timestamp) : null;

        if (firstIn && !isTimeBefore(firstIn, 9, 5)) summaryMap[sid].late++;
        if (lastOut && isTimeBefore(lastOut, 18, 0)) summaryMap[sid].early++;
        if (firstIn && !lastOut && day.date < todayIST) summaryMap[sid].logoutMissed++;
      }

      summaryMap[sid].totalHours += Number(sum.totalHours || 0);
    });
    summaryList = Object.values(summaryMap);
  }

  // SHEET 1: HR-Summary
  const sheet1 = utils.json_to_sheet(
    summaryList.map((s) => ({
      Name: s.name,
      Role: s.role,
      "Total Days": s.totalDays,
      "Present Days": s.presentDays,
      "WFO Days": s.wfoDays,
      "WFH Days": s.wfhDays,
      Leave: s.leave,
      Late: s.late,
      Early: s.early,
      Absent: s.absent,
      "Logout Missed": s.logoutMissed,
      "Total Hours": Number(s.totalHours || 0).toFixed(2),
    }))
  );
  sheet1["!cols"] = [
    { wch: 28 },
    { wch: 20 },
    { wch: 11 },
    { wch: 13 },
    { wch: 10 },
    { wch: 10 },
    { wch: 8 },
    { wch: 8 },
    { wch: 8 },
    { wch: 9 },
    { wch: 14 },
    { wch: 13 },
  ];

  // SHEET 2: Individual Blocks
  const sheet2Rows = [{ A: `Report Generated (IST): ${generatedAtLabel}` }, {}];
  for (const s of summaryList) {
    sheet2Rows.push(
      { A: `Employee: ${s.name}` },
      { A: `Role: ${s.role}` },
      { A: `Date Range: ${rangeLabel}` },
      { A: `Total Days: ${s.totalDays}` },
      { A: `Present Days: ${s.presentDays}` },
      { A: `WFO Days: ${s.wfoDays}` },
      { A: `WFH Days: ${s.wfhDays}` },
      { A: `Leave: ${s.leave}` },
      { A: `Late Login: ${s.late}` },
      { A: `Early Logout: ${s.early}` },
      { A: `Absent: ${s.absent}` },
      { A: `Logout Missed: ${s.logoutMissed}` },
      { A: `Total Hours: ${Number(s.totalHours || 0).toFixed(2)}` },
      {},
      {}
    );
  }
  const sheet2 = utils.json_to_sheet(sheet2Rows, { skipHeader: true });
  sheet2["!cols"] = [{ wch: 42 }];

  // SHEET 3: Raw-Logs (including Leave and Absent days)
  const sheet3 = utils.json_to_sheet(
    logs.map((day) => {
      const sum = calculateSummary(day);
      const dayLogs = Array.isArray(day.logs) ? day.logs : [];
      const inLogs = dayLogs
        .filter((l) => l.type === "IN" && safeDate(l.timestamp))
        .sort((a, b) => safeDate(a.timestamp) - safeDate(b.timestamp));
      const outLogs = dayLogs
        .filter((l) => l.type === "OUT" && safeDate(l.timestamp))
        .sort((a, b) => safeDate(a.timestamp) - safeDate(b.timestamp));

      const firstIn = safeDate(day.clockIn) || (inLogs.length > 0 ? safeDate(inLogs[0].timestamp) : sum.clockIn);
      const lastOut = safeDate(day.clockOut) || (outLogs.length > 0 ? safeDate(outLogs[outLogs.length - 1].timestamp) : sum.clockOut);
      const isLate =
        typeof day.isLate === "boolean"
          ? day.isLate
          : Boolean(firstIn && !isTimeBefore(firstIn, 9, 5));
      const isEarly =
        typeof day.isEarly === "boolean"
          ? day.isEarly
          : Boolean(lastOut && isTimeBefore(lastOut, 18, 0));
      const isInProgress =
        typeof day.isInProgress === "boolean"
          ? day.isInProgress
          : Boolean(firstIn && !lastOut && day.date === todayIST);
      const dayHours =
        typeof day.totalHours === "number" ? day.totalHours : Number(sum.totalHours || 0);

      const lateInReason = isLate
        ? day.lateInReason || inLogs[0]?.reason || "--"
        : "--";
      const earlyOutReason = isEarly
        ? day.earlyOutReason || outLogs[outLogs.length - 1]?.reason || "--"
        : "--";
      const sid = typeof day.adminId === "string" ? day.adminId : day.adminId?._id || day.adminId?.id || day.admin_id;
      const dayWorkMode =
        sum.status === "Leave" || sum.status === "Absent"
          ? ""
          : day.workMode || inLogs[0]?.workMode || "WFO";

      return {
        Name: getStaffName(day),
        Role: getRole(sid, day.adminId?.role),
        Date: formatDateDMY(day.date),
        Status: day.status || sum.status,
        "Work Mode":
          dayWorkMode === "WFH"
            ? "Work from Home (WFH)"
            : dayWorkMode === "WFO"
              ? "Work from Office (WFO)"
              : "—",
        IN: firstIn
          ? firstIn.toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata" })
          : "—",
        OUT: lastOut
          ? lastOut.toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata" })
          : isInProgress
            ? "In Progress"
            : "—",
        "Total Hours": Number(dayHours || 0).toFixed(2),
        "Late In Reason": lateInReason,
        "Early Out Reason": earlyOutReason,
        Notes: day.note || "—",
      };
    })
  );
  sheet3["!cols"] = [
    { wch: 28 },
    { wch: 20 },
    { wch: 12 },
    { wch: 10 },
    { wch: 22 },
    { wch: 13 },
    { wch: 13 },
    { wch: 12 },
    { wch: 22 },
    { wch: 22 },
    { wch: 28 },
  ];

  // BUILD WB
  const wb = utils.book_new();
  utils.book_append_sheet(wb, sheet1, "HR-Summary");
  utils.book_append_sheet(wb, sheet2, "Individuals");
  utils.book_append_sheet(wb, sheet3, "Raw-Logs");

  const safeLabel = String(selectedOption?.label || "Staff")
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/_+/g, "_");
  const modeSuffix = workMode && workMode !== "all" ? `-${workMode}` : "";
  const fileRange =
    resolvedFrom && resolvedTo
      ? `${formatDateSlugDMY(resolvedFrom)}_to_${formatDateSlugDMY(resolvedTo)}`
      : month;
  const fileName = `Attendance-Report-${selected === "all" ? "All" : safeLabel}${modeSuffix}-${fileRange}.xlsx`;
  writeFile(wb, fileName);
}

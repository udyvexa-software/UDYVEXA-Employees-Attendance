import axios from "../../../axiosConfig";
import { utils, writeFile } from "xlsx";
import { calculateSummary } from "./calculateSummary";
import { isTimeBefore } from "./dateHelpers";

// -------- FETCH FULL MONTH DATA --------
async function fetchFullMonth({ month, selected }) {
  const params = new URLSearchParams({ month });
  if (selected && selected !== "all") params.append("adminId", selected);

  const res = await axios.get(`/attendance/export-full?${params.toString()}`);
  return res.data?.logs || [];
}

export default async function exportFullExcel({
  month,
  staffList,
  selected,
  selectedOption,
}) {
  const logs = await fetchFullMonth({ month, selected });

  if (!logs || logs.length === 0) {
    alert("No attendance logs found");
    return;
  }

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

  const getRole = (id) => {
    const s = staffList.find((x) => String(x._id) === String(id) || String(x.id) === String(id));
    return s?.role || "Admin";
  };

  // SUMMARY
  const summaryMap = {};

  logs.forEach((day) => {
    const sid = typeof day.adminId === "string" ? day.adminId : day.adminId?._id || day.adminId?.id || day.admin_id || "unknown";
    if (!sid) return;

    if (!summaryMap[sid]) {
      summaryMap[sid] = {
        name: getStaffName(day),
        role: getRole(sid),
        totalDays: 0,
        present: 0,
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

    const inLogs = day.logs.filter((l) => l.type === "IN").sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
    const outLogs = day.logs.filter((l) => l.type === "OUT").sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
    const dayWorkMode = day.workMode || inLogs[0]?.workMode || null;

    if (sum.status === 'Leave') {
        summaryMap[sid].leave++;
    } else if (sum.status === 'Absent') {
        summaryMap[sid].absent++;
    } else { // Present
        summaryMap[sid].present++;
        if (dayWorkMode === "WFO") summaryMap[sid].wfoDays++;
        else if (dayWorkMode === "WFH") summaryMap[sid].wfhDays++;

        const firstInTimestamp = inLogs.length > 0 ? new Date(inLogs[0].timestamp) : null;
        const lastOutTimestamp = outLogs.length > 0 ? new Date(outLogs[outLogs.length - 1].timestamp) : null;

        if (firstInTimestamp) {
            if (!isTimeBefore(firstInTimestamp, 9, 5)) {
                summaryMap[sid].late++;
            }
        }

        if (lastOutTimestamp) {
            if (isTimeBefore(lastOutTimestamp, 18, 0)) {
                summaryMap[sid].early++;
            }
        }

        if (inLogs.length > 0 && outLogs.length === 0) {
            summaryMap[sid].logoutMissed++;
        }
    }

    summaryMap[sid].totalHours += sum.totalHours;
  });

  const sheet1 = utils.json_to_sheet(
    Object.values(summaryMap).map((s) => ({
      Name: s.name,
      Role: s.role,
      "Total Days": s.totalDays,
      Present: s.present,
      "WFO Days": s.wfoDays,
      "WFH Days": s.wfhDays,
      Leave: s.leave,
      Late: s.late,
      Early: s.early,
      Absent: s.absent,
      "Logout Missed": s.logoutMissed,
      "Total Hours": s.totalHours.toFixed(2),
    })),
  );

  // INDIVIDUAL BLOCKS
  const sheet2Rows = [];
  for (const sid of Object.keys(summaryMap)) {
    const s = summaryMap[sid];

    sheet2Rows.push(
      { A: `Employee: ${s.name}` },
      { A: `Role: ${s.role}` },
      { A: `Month: ${month}` },
      { A: `Working Days: ${s.totalDays}` },
      { A: `Present: ${s.present}` },
      { A: `Work from Office (WFO): ${s.wfoDays}` },
      { A: `Work from Home (WFH): ${s.wfhDays}` },
      { A: `Leave: ${s.leave}` },
      { A: `Late Login: ${s.late}` },
      { A: `Early Logout: ${s.early}` },
      { A: `Absent: ${s.absent}` },
      { A: `Logout Missed: ${s.logoutMissed}` },
      { A: `Total Hours: ${s.totalHours.toFixed(2)}` },
      {},
      {},
    );
  }
  const sheet2 = utils.json_to_sheet(sheet2Rows, { skipHeader: true });

  // RAW LOGS
  const sheet3 = utils.json_to_sheet(
    logs.map((day) => {
      const sum = calculateSummary(day);

      const inLogs = day.logs.filter((l) => l.type === "IN").sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
      const outLogs = day.logs.filter((l) => l.type === "OUT").sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

      const firstInTimestamp = inLogs.length > 0 ? new Date(inLogs[0].timestamp) : null;
      const lastOutTimestamp = outLogs.length > 0 ? new Date(outLogs[outLogs.length - 1].timestamp) : null;

      let isLate = false;
      let isEarly = false;

      if (firstInTimestamp) {
        if (!isTimeBefore(firstInTimestamp, 9, 5)) {
            isLate = true;
        }
      }

      if (lastOutTimestamp) {
        if (isTimeBefore(lastOutTimestamp, 18, 0)) {
            isEarly = true;
        }
      }

      const lateInReason = isLate ? (inLogs[0].reason || '--') : '--';
      const earlyOutReason = isEarly ? (outLogs[outLogs.length - 1].reason || '--') : '--';
      const sid = typeof day.adminId === "string" ? day.adminId : day.adminId?._id || day.adminId?.id || day.admin_id;
      const dayWorkMode = day.workMode || inLogs[0]?.workMode || "";
      return {
        Name: getStaffName(day),
        Role: getRole(sid),
        Date: day.date,
        Status: sum.status,
        "Work Mode":
          dayWorkMode === "WFH"
            ? "Work from Home (WFH)"
            : dayWorkMode === "WFO"
            ? "Work from Office (WFO)"
            : "—",
        IN:
          sum.clockIn ?
            sum.clockIn.toLocaleTimeString("en-IN", {
              timeZone: "Asia/Kolkata",
            })
          : "—",
        OUT:
          sum.clockOut ?
            sum.clockOut.toLocaleTimeString("en-IN", {
              timeZone: "Asia/Kolkata",
            })
          : "—",
        "Total Hours": sum.totalHours.toFixed(2),
        "Late In Reason": lateInReason,
        "Early Out Reason": earlyOutReason,
      };
    }),
  );

  // BUILD WB
  const wb = utils.book_new();
  utils.book_append_sheet(wb, sheet1, "HR-Summary");
  utils.book_append_sheet(wb, sheet2, "Individuals");
  utils.book_append_sheet(wb, sheet3, "Raw-Logs");

  const safeLabel = String(selectedOption?.label || "Staff")
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/_+/g, "_");
  const fileName = `Attendance-Report-${selected === "all" ? "All" : safeLabel}-${month}.xlsx`;
  writeFile(wb, fileName);
}

// controllers/attendanceController.js
import { supabase } from "../config/supabaseClient.js";

const getISTComponents = (date) => {
  const year = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
  }).format(date);
  const month = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    month: "2-digit",
  }).format(date);
  const day = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
  }).format(date);
  const hours = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    hour12: false,
  }).format(date);
  const minutes = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    minute: "2-digit",
  }).format(date);

  const finalHours = hours === "24" ? 0 : parseInt(hours, 10);

  return {
    year: parseInt(year, 10),
    month: parseInt(month, 10),
    day: parseInt(day, 10),
    hours: finalHours,
    minutes: parseInt(minutes, 10),
  };
};

const getISTDateString = (date) => {
  const { year, month, day } = getISTComponents(date);
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
};

const LATE_IN_HOURS = 9;
const LATE_IN_MINUTES = 5;
const EARLY_OUT_HOURS = 18;
const EARLY_OUT_MINUTES = 0;
const ALLOWED_WORK_MODES = ["WFO", "WFH"];

const normalizeWorkMode = (val) => {
  const upper = String(val || "").trim().toUpperCase();
  return ALLOWED_WORK_MODES.includes(upper) ? upper : null;
};

const extractDayWorkMode = (logs = []) => {
  const list = Array.isArray(logs) ? logs : [];
  const inLog = list.find((l) => l.type === "IN" && l.workMode);
  if (inLog?.workMode) return normalizeWorkMode(inLog.workMode);
  const anyLog = list.find((l) => l.workMode);
  return anyLog?.workMode ? normalizeWorkMode(anyLog.workMode) : null;
};

const resolveRecordWorkMode = (record) =>
  normalizeWorkMode(record?.work_mode ?? record?.workMode) ||
  extractDayWorkMode(record?.logs);

const isMissingWorkModeColumnError = (error) => {
  if (!error) return false;
  const code = String(error.code || "");
  const msg = String(error.message || "");
  return code === "42703" || code === "PGRST204" || /work_mode/i.test(msg);
};

const isTimeBefore = (date, targetHours, targetMinutes) => {
  const { hours, minutes } = getISTComponents(date);
  return hours < targetHours || (hours === targetHours && minutes < targetMinutes);
};

/* ------------------------------------------------------------------
   POST /api/attendance/mark
------------------------------------------------------------------- */
export const markAttendance = async (req, res) => {
  try {
    const { type, reason, workMode } = req.body || {};

    if (!["IN", "OUT", "LEAVE"].includes(type))
      return res.status(400).json({ message: "Invalid type" });

    const adminId = req.admin?.id || req.admin?._id;
    if (!adminId) return res.status(401).json({ message: "Unauthorized" });
    const isHybrid = Boolean(req.admin?.hybridEnabled);

    const now = new Date();
    const date = getISTDateString(now);

    // Fetch existing attendance record for today
    const { data: record, error: fetchErr } = await supabase
      .from("attendances")
      .select("*")
      .eq("admin_id", adminId)
      .eq("date", date)
      .maybeSingle();

    if (fetchErr) {
      console.error("Attendance lookup error:", fetchErr);
    }

    let logs = record && Array.isArray(record.logs) ? [...record.logs] : [];
    let currentStatus = record?.status || (type === "LEAVE" ? "Leave" : "Present");

    if (record && record.status === "Leave" && type !== "LEAVE") {
      return res.status(400).json({
        message: "You are on leave today; cannot mark attendance.",
      });
    }

    if (type === "LEAVE" && record?.status === "Leave")
      return res.status(400).json({ message: "Already marked leave today" });

    if (logs.some((l) => l.type === type))
      return res.status(400).json({ message: `Already clocked ${type}` });

    let resolvedWorkMode = null;
    if (type === "IN") {
      if (isHybrid) {
        const normalizedMode = normalizeWorkMode(workMode);
        if (!normalizedMode) {
          return res.status(400).json({
            requireWorkMode: true,
            message: "Please select Work from Office (WFO) or Work from Home (WFH) before punching IN.",
          });
        }
        resolvedWorkMode = normalizedMode;
      } else {
        resolvedWorkMode = "WFO";
      }
    } else if (type === "OUT") {
      resolvedWorkMode = extractDayWorkMode(logs) || (isHybrid ? normalizeWorkMode(workMode) : "WFO") || "WFO";
    }

    // Late IN from 09:05 IST ⇒ require reason
    if (type === "IN") {
      if (!isTimeBefore(now, LATE_IN_HOURS, LATE_IN_MINUTES)) {
        if (!reason?.toString().trim()) {
          return res.status(422).json({
            requireReason: true,
            message: "Late arrival — reason required",
          });
        }
      }
    }

    // Early OUT before 18:00 IST ⇒ require reason
    if (type === "OUT") {
      if (isTimeBefore(now, EARLY_OUT_HOURS, EARLY_OUT_MINUTES)) {
        if (!reason?.toString().trim()) {
          return res.status(422).json({
            requireReason: true,
            message: "Early leaving — reason required",
          });
        }
      }
    }

    // Leave always requires reason
    if (type === "LEAVE") {
      if (!reason?.toString().trim()) {
        return res.status(422).json({
          requireReason: true,
          message: "Leave reason required",
        });
      }
      currentStatus = "Leave";
    }

    logs.push({
      type,
      timestamp: now.toISOString(),
      reason: reason || "",
      ...(resolvedWorkMode ? { workMode: resolvedWorkMode } : {}),
    });

    const nextWorkMode =
      resolvedWorkMode ||
      resolveRecordWorkMode(record) ||
      "";

    let updatedRecord;
    if (record) {
      const updatePayload = {
        logs,
        status: currentStatus,
        work_mode: nextWorkMode,
        name: req.admin?.name || record.name,
        updated_at: now.toISOString(),
      };
      let { data: updated, error: updateErr } = await supabase
        .from("attendances")
        .update(updatePayload)
        .eq("id", record.id)
        .select()
        .single();

      if (isMissingWorkModeColumnError(updateErr)) {
        const fallbackPayload = { ...updatePayload };
        delete fallbackPayload.work_mode;
        const retry = await supabase
          .from("attendances")
          .update(fallbackPayload)
          .eq("id", record.id)
          .select()
          .single();
        updated = retry.data;
        updateErr = retry.error;
      }

      if (updateErr) throw updateErr;
      updatedRecord = updated;
    } else {
      const insertPayload = {
        admin_id: adminId,
        name: req.admin?.name || "Admin",
        date,
        status: currentStatus,
        work_mode: nextWorkMode,
        logs,
        created_at: now.toISOString(),
        updated_at: now.toISOString(),
      };
      let { data: inserted, error: insertErr } = await supabase
        .from("attendances")
        .insert([insertPayload])
        .select()
        .single();

      if (isMissingWorkModeColumnError(insertErr)) {
        const fallbackPayload = { ...insertPayload };
        delete fallbackPayload.work_mode;
        const retry = await supabase
          .from("attendances")
          .insert([fallbackPayload])
          .select()
          .single();
        inserted = retry.data;
        insertErr = retry.error;
      }

      if (insertErr) throw insertErr;
      updatedRecord = inserted;
    }

    return res.json({
      message: `${type} marked successfully`,
      record: {
        _id: updatedRecord.id,
        id: updatedRecord.id,
        adminId: {
          _id: req.admin?.id,
          id: req.admin?.id,
          name: req.admin?.name,
          email: req.admin?.email,
          role: req.admin?.role,
        },
        name: updatedRecord.name,
        date: updatedRecord.date,
        status: updatedRecord.status,
        workMode: resolveRecordWorkMode(updatedRecord),
        logs: updatedRecord.logs,
      },
    });
  } catch (err) {
    console.error("Attendance mark error:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

/* ------------------------------------------------------------------
   GET /api/attendance/me
------------------------------------------------------------------- */
export const getMyAttendance = async (req, res) => {
  try {
    const adminId = req.admin?.id || req.admin?._id;

    if (!adminId) return res.status(401).json({ message: "Unauthorized" });

    const todayStr = getISTDateString(new Date());

    const { data: todayDoc } = await supabase
      .from("attendances")
      .select("*")
      .eq("admin_id", adminId)
      .eq("date", todayStr)
      .maybeSingle();

    const { data: recentDocs } = await supabase
      .from("attendances")
      .select("*")
      .eq("admin_id", adminId)
      .order("date", { ascending: false })
      .limit(100);

    const recentLogs = [];

    for (const d of recentDocs || []) {
      const logsArr = Array.isArray(d.logs) ? d.logs : [];
      for (const l of logsArr) {
        recentLogs.push({
          _id: `${d.id}-${l.timestamp || Math.random().toString(36).slice(2, 9)}`,
          date: d.date,
          type: l.type,
          timestamp: l.timestamp,
          reason: l.reason,
          workMode: l.workMode ? normalizeWorkMode(l.workMode) : null,
        });
      }
      if (recentLogs.length >= 100) break;
    }

    recentLogs.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    res.json({
      data: {
        today: todayDoc
          ? {
              _id: todayDoc.id,
              id: todayDoc.id,
              adminId: todayDoc.admin_id,
              name: todayDoc.name,
              date: todayDoc.date,
              status: todayDoc.status,
              workMode: resolveRecordWorkMode(todayDoc),
              logs: todayDoc.logs,
            }
          : null,
        recent: recentLogs.slice(0, 100),
      },
    });
  } catch (err) {
    console.error("Get my attendance error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/* ------------------------------------------------------------------
   GET /api/attendance/report (Supreme)
------------------------------------------------------------------- */
const isValidDateStr = (val) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(val || ""))) return false;
  const [y, m, d] = String(val).split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
};

const formatDateDMY = (dateStr) => {
  const parts = String(dateStr || "").split("-");
  return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : String(dateStr || "");
};

const resolveDateRange = ({ fromDate, toDate, month } = {}) => {
  const cleanFrom = typeof fromDate === "string" ? fromDate.trim() : "";
  const cleanTo = typeof toDate === "string" ? toDate.trim() : "";
  const cleanMonth = typeof month === "string" ? month.trim() : "";

  if (cleanFrom || cleanTo) {
    if (!isValidDateStr(cleanFrom) || !isValidDateStr(cleanTo)) {
      return { error: "Valid fromDate and toDate required (YYYY-MM-DD)" };
    }
    if (cleanFrom > cleanTo) {
      return { error: "fromDate cannot be after toDate" };
    }
    return {
      rangeStart: cleanFrom,
      rangeEnd: cleanTo,
      month: cleanFrom.slice(0, 7) === cleanTo.slice(0, 7) ? cleanFrom.slice(0, 7) : "",
    };
  }

  if (cleanMonth && /^\d{4}-\d{2}$/.test(cleanMonth)) {
    const { monthStart, monthEnd } = getMonthBounds(cleanMonth);
    return { rangeStart: monthStart, rangeEnd: monthEnd, month: cleanMonth };
  }

  return { error: "Valid fromDate & toDate (YYYY-MM-DD) or month (YYYY-MM) required" };
};

export const getReport = async (req, res) => {
  try {
    const callerRole = req.admin?.role || req.admin?.roleName || null;

    if (callerRole?.toLowerCase() !== "supreme") {
      return res.status(403).json({ message: "Forbidden" });
    }

    const { adminId, month, fromDate, toDate, page = 1, limit = 10, workMode } = req.query;
    const range = resolveDateRange({ fromDate, toDate, month });
    if (range.error) {
      return res.status(400).json({ message: range.error });
    }
    const { rangeStart, rangeEnd } = range;

    const workModeFilter = normalizeWorkMode(workMode);
    const PAGE_SIZE = Math.max(1, Number(limit) || 10);
    const currentPage = Math.max(1, Number(page) || 1);
    const from = (currentPage - 1) * PAGE_SIZE;
    const to = from + PAGE_SIZE - 1;

    let docs = [];
    let total = 0;

    if (workModeFilter) {
      let filteredQuery = supabase
        .from("attendances")
        .select("*, admin:admins(id, name, email)")
        .gte("date", rangeStart)
        .lte("date", rangeEnd);
      if (adminId && adminId !== "all") {
        filteredQuery = filteredQuery.eq("admin_id", adminId);
      }
      const { data: allMatchingDocs, error } = await filteredQuery
        .order("date", { ascending: false })
        .order("created_at", { ascending: false });
      if (error) throw error;

      const matching = (allMatchingDocs || []).filter(
        (d) => resolveRecordWorkMode(d) === workModeFilter
      );
      total = matching.length;
      docs = matching.slice(from, to + 1);
    } else {
      let query = supabase
        .from("attendances")
        .select("*, admin:admins(id, name, email)", { count: "exact" })
        .gte("date", rangeStart)
        .lte("date", rangeEnd);

      if (adminId && adminId !== "all") {
        query = query.eq("admin_id", adminId);
      }

      const { data: pagedDocs, count, error } = await query
        .order("date", { ascending: false })
        .order("created_at", { ascending: false })
        .range(from, to);

      if (error) throw error;
      docs = pagedDocs || [];
      total = typeof count === "number" ? count : docs.length;
    }

    // Fetch full-range status/logs for accurate summary counts across all pages
    let summaryQuery = supabase
      .from("attendances")
      .select("date, status, work_mode, logs")
      .gte("date", rangeStart)
      .lte("date", rangeEnd);
    if (adminId && adminId !== "all") {
      summaryQuery = summaryQuery.eq("admin_id", adminId);
    }
    let { data: summaryDocs, error: summaryErr } = await summaryQuery;
    if (isMissingWorkModeColumnError(summaryErr)) {
      let fallbackSummaryQuery = supabase
        .from("attendances")
        .select("date, status, logs")
        .gte("date", rangeStart)
        .lte("date", rangeEnd);
      if (adminId && adminId !== "all") {
        fallbackSummaryQuery = fallbackSummaryQuery.eq("admin_id", adminId);
      }
      const retrySummary = await fallbackSummaryQuery;
      summaryDocs = retrySummary.data;
    }

    // Fetch missing admin names if Supabase relation didn't return admin object
    const missingAdminIds = Array.from(
      new Set(
        (docs || [])
          .filter((d) => !d.admin && d.admin_id)
          .map((d) => d.admin_id)
      )
    );

    let adminMap = {};
    if (missingAdminIds.length > 0) {
      try {
        const { data: adminsData } = await supabase
          .from("admins")
          .select("id, name, email")
          .in("id", missingAdminIds);

        (adminsData || []).forEach((adm) => {
          adminMap[adm.id] = adm;
        });
      } catch (admErr) {
        console.error("Error fetching admin lookup map:", admErr);
      }
    }

    const computeFlags = (d) => {
      const flags = [];
      const logs = Array.isArray(d.logs) ? [...d.logs] : [];
      const isLeave = d.status === "Leave" || logs.some((l) => l.type === "LEAVE");
      if (isLeave) {
        flags.push("Leave");
      }

      const inLogs = logs
        .filter((l) => l.type === "IN")
        .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

      const outLogs = logs
        .filter((l) => l.type === "OUT")
        .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

      const firstInTimestamp = inLogs[0]?.timestamp;
      const lastOutTimestamp = outLogs[outLogs.length - 1]?.timestamp;

      if (firstInTimestamp && !isTimeBefore(new Date(firstInTimestamp), LATE_IN_HOURS, LATE_IN_MINUTES)) {
        flags.push("Late");
      }
      if (lastOutTimestamp && isTimeBefore(new Date(lastOutTimestamp), EARLY_OUT_HOURS, EARLY_OUT_MINUTES)) {
        flags.push("Early");
      }
      return { flags: [...new Set(flags)], logs, isLeave };
    };

    let presentCount = 0;
    let lateCount = 0;
    let earlyCount = 0;
    let leaveCount = 0;
    let absentCount = 0;
    let wfoCount = 0;
    let wfhCount = 0;
    let todayWfoCount = 0;
    let todayWfhCount = 0;
    const todayDateStr = getISTDateString(new Date());

    (summaryDocs || []).forEach((d) => {
      const { flags } = computeFlags(d);
      if (flags.includes("Leave")) leaveCount++;
      else if (String(d.status || "").toLowerCase() === "absent") absentCount++;
      else presentCount++;
      if (flags.includes("Late")) lateCount++;
      if (flags.includes("Early")) earlyCount++;

      const mode = resolveRecordWorkMode(d);
      if (mode === "WFO") {
        wfoCount++;
        if (d.date === todayDateStr) todayWfoCount++;
      } else if (mode === "WFH") {
        wfhCount++;
        if (d.date === todayDateStr) todayWfhCount++;
      }
    });

    const rows = (docs || []).map((d) => {
      const { flags, logs } = computeFlags(d);

      const adminObj = d.admin || adminMap[d.admin_id] || null;
      const employeeName =
        adminObj?.name ||
        (d.name && d.name !== "Unknown" ? d.name : null) ||
        adminObj?.email ||
        "Staff Member";

      return {
        adminId: {
          _id: d.admin_id,
          id: d.admin_id,
          name: employeeName,
          email: adminObj?.email || "",
        },
        name: employeeName,
        date: d.date,
        status: d.status || (flags.includes("Leave") ? "Leave" : "Present"),
        workMode: resolveRecordWorkMode(d),
        logs,
        flags,
      };
    });

    const totalNum = typeof total === "number" ? total : (docs || []).length;
    const totalPages = Math.max(1, Math.ceil(totalNum / PAGE_SIZE) || 1);

    return res.json({
      data: {
        logs: rows,
        meta: {
          page: currentPage,
          pageSize: PAGE_SIZE,
          total: totalNum,
          totalPages,
          hasNextPage: currentPage < totalPages,
          hasPrevPage: currentPage > 1,
        },
        summary: {
          presentCount,
          lateCount,
          earlyCount,
          leaveCount,
          absentCount,
          wfoCount,
          wfhCount,
          todayWfoCount,
          todayWfhCount,
        },
      },
    });
  } catch (err) {
    console.error("Get report error:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

/* ------------------------------------------------------------------
   GET /api/attendance/all (Supreme)
------------------------------------------------------------------- */
export const getAllAttendance = async (req, res) => {
  try {
    const callerRole = req.admin?.role || req.admin?.roleName || null;

    if (callerRole?.toLowerCase() !== "supreme")
      return res.status(403).json({ message: "Forbidden" });

    const { month, limit = 200 } = req.query;
    let query = supabase.from("attendances").select("*, admin:admins(id, name, email, role)");

    if (month) {
      if (!/^\d{4}-\d{2}$/.test(String(month))) {
        return res.status(400).json({ message: "Valid month required (YYYY-MM)" });
      }
      query = query.like("date", `${month}%`);
    }

    const { data: logs, error } = await query
      .order("date", { ascending: false })
      .limit(Number(limit));

    if (error) throw error;

    const missingAdminIds = Array.from(
      new Set(
        (logs || [])
          .filter((d) => !d.admin && d.admin_id)
          .map((d) => d.admin_id)
      )
    );

    let adminMap = {};
    if (missingAdminIds.length > 0) {
      const { data: adminsData } = await supabase
        .from("admins")
        .select("id, name, email, role")
        .in("id", missingAdminIds);

      (adminsData || []).forEach((adm) => {
        adminMap[adm.id] = adm;
      });
    }

    const formatted = (logs || []).map((d) => {
      const adminObj = d.admin || adminMap[d.admin_id] || null;
      const employeeName = adminObj?.name || (d.name && d.name !== "Unknown" ? d.name : null) || adminObj?.email || "Staff Member";
      const dayLogs = Array.isArray(d.logs) ? d.logs : [];
      const flags = [];
      if (d.status === "Leave" || dayLogs.some((l) => l.type === "LEAVE")) {
        flags.push("Leave");
      }
      const inLogs = dayLogs
        .filter((l) => l.type === "IN")
        .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
      const outLogs = dayLogs
        .filter((l) => l.type === "OUT")
        .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
      if (inLogs[0]?.timestamp && !isTimeBefore(new Date(inLogs[0].timestamp), LATE_IN_HOURS, LATE_IN_MINUTES)) {
        flags.push("Late");
      }
      if (outLogs[outLogs.length - 1]?.timestamp && isTimeBefore(new Date(outLogs[outLogs.length - 1].timestamp), EARLY_OUT_HOURS, EARLY_OUT_MINUTES)) {
        flags.push("Early");
      }
      return {
        _id: d.id,
        id: d.id,
        adminId: {
          _id: d.admin_id,
          id: d.admin_id,
          name: employeeName,
          email: adminObj?.email || "",
          role: adminObj?.role || "Admin",
        },
        name: employeeName,
        date: d.date,
        status: d.status,
        workMode: resolveRecordWorkMode(d),
        logs: dayLogs,
        flags: [...new Set(flags)],
      };
    });

    res.json({ data: formatted });
  } catch (err) {
    console.error("Fetch attendance error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/* ------------------------------------------------------------------
   GET /api/attendance/export
------------------------------------------------------------------- */
export const exportAttendanceData = async (req, res) => {
  try {
    const callerRole = req.admin?.role || req.admin?.roleName;
    if (callerRole?.toLowerCase() !== "supreme") {
      return res.status(403).json({ message: "Forbidden" });
    }

    const { data: logs, error } = await supabase
      .from("attendances")
      .select("*, admin:admins(id, name, email, role)")
      .order("date", { ascending: false });

    if (error) throw error;

    const missingAdminIds = Array.from(
      new Set(
        (logs || [])
          .filter((d) => !d.admin && d.admin_id)
          .map((d) => d.admin_id)
      )
    );

    let adminMap = {};
    if (missingAdminIds.length > 0) {
      const { data: adminsData } = await supabase
        .from("admins")
        .select("id, name, email, role")
        .in("id", missingAdminIds);

      (adminsData || []).forEach((adm) => {
        adminMap[adm.id] = adm;
      });
    }

    const formatted = (logs || []).map((d) => {
      const adminObj = d.admin || adminMap[d.admin_id] || null;
      const employeeName = adminObj?.name || (d.name && d.name !== "Unknown" ? d.name : null) || adminObj?.email || "Staff Member";
      const dayLogs = Array.isArray(d.logs) ? d.logs : [];
      const flags = [];
      if (d.status === "Leave" || dayLogs.some((l) => l.type === "LEAVE")) {
        flags.push("Leave");
      }
      const inLogs = dayLogs
        .filter((l) => l.type === "IN")
        .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
      const outLogs = dayLogs
        .filter((l) => l.type === "OUT")
        .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
      if (inLogs[0]?.timestamp && !isTimeBefore(new Date(inLogs[0].timestamp), LATE_IN_HOURS, LATE_IN_MINUTES)) {
        flags.push("Late");
      }
      if (outLogs[outLogs.length - 1]?.timestamp && isTimeBefore(new Date(outLogs[outLogs.length - 1].timestamp), EARLY_OUT_HOURS, EARLY_OUT_MINUTES)) {
        flags.push("Early");
      }
      return {
        _id: d.id,
        id: d.id,
        adminId: {
          _id: d.admin_id,
          id: d.admin_id,
          name: employeeName,
          email: adminObj?.email || "",
          role: adminObj?.role || "Admin",
        },
        name: employeeName,
        date: d.date,
        status: d.status,
        workMode: resolveRecordWorkMode(d),
        logs: dayLogs,
        flags: [...new Set(flags)],
      };
    });

    res.json({ data: formatted });
  } catch (err) {
    console.error("Export attendance error:", err);
    res.status(500).json({ message: "Export failed" });
  }
};

const safeParseDate = (ts) => {
  if (!ts) return null;
  if (ts instanceof Date) return isNaN(ts.getTime()) ? null : ts;
  if (typeof ts === "object" && ts.$date) {
    const d = new Date(ts.$date);
    return isNaN(d.getTime()) ? null : d;
  }
  const d = new Date(ts);
  return isNaN(d.getTime()) ? null : d;
};

const toDateKeyUTCOrIST = (val) => {
  if (!val) return "";
  const str = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  const d = safeParseDate(val);
  return d ? getISTDateString(d) : "";
};

const getMonthBounds = (month) => {
  const [yearStr, monStr] = String(month).split("-");
  const year = Number(yearStr);
  const mon = Number(monStr);
  const daysInMonth = new Date(Date.UTC(year, mon, 0)).getUTCDate();
  return {
    year,
    mon,
    daysInMonth,
    monthStart: `${yearStr}-${monStr}-01`,
    monthEnd: `${yearStr}-${monStr}-${String(daysInMonth).padStart(2, "0")}`,
  };
};

const isSundayDateStr = (dateStr) => {
  const [y, m, d] = String(dateStr).split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay() === 0;
};

const listDateStringsInclusive = (startStr, endStr) => {
  if (!startStr || !endStr || startStr > endStr) return [];
  const [sy, sm, sd] = startStr.split("-").map(Number);
  const [ey, em, ed] = endStr.split("-").map(Number);
  const cur = new Date(Date.UTC(sy, sm - 1, sd));
  const end = new Date(Date.UTC(ey, em - 1, ed));
  const dates = [];
  while (cur <= end) {
    const y = cur.getUTCFullYear();
    const m = String(cur.getUTCMonth() + 1).padStart(2, "0");
    const d = String(cur.getUTCDate()).padStart(2, "0");
    dates.push(`${y}-${m}-${d}`);
    cur.setUTCDate(cur.getUTCDate() + 1);
  }
  return dates;
};

const fetchAllAttendanceRowsForRange = async ({ rangeStart, rangeEnd, adminId }) => {
  const PAGE = 1000;
  let offset = 0;
  const allRows = [];

  while (true) {
    let query = supabase
      .from("attendances")
      .select("*, admin:admins(id, name, email, role)")
      .gte("date", rangeStart)
      .lte("date", rangeEnd)
      .order("date", { ascending: true })
      .order("id", { ascending: true })
      .range(offset, offset + PAGE - 1);

    if (adminId && adminId !== "all") {
      query = query.eq("admin_id", adminId);
    }

    const { data, error } = await query;
    if (error) throw error;
    const chunk = data || [];
    allRows.push(...chunk);
    if (chunk.length < PAGE) break;
    offset += PAGE;
  }

  return allRows;
};

export const buildMonthlyAttendanceExport = async ({
  fromDate = "",
  toDate = "",
  month = "",
  adminId = "all",
  workMode = "",
  now = new Date(),
}) => {
  const range = resolveDateRange({ fromDate, toDate, month });
  if (range.error) {
    const err = new Error(range.error);
    err.statusCode = 400;
    throw err;
  }
  const { rangeStart, rangeEnd } = range;
  const todayIST = getISTDateString(now);
  const effectiveEnd = rangeEnd < todayIST ? rangeEnd : todayIST;
  const workModeFilter = normalizeWorkMode(workMode);
  const filterByAdmin = Boolean(adminId && adminId !== "all");

  // Fetch attendances, approved leaves, holidays, and admins in parallel
  const attendancePromise = fetchAllAttendanceRowsForRange({ rangeStart, rangeEnd, adminId });

  let leavesQuery = supabase
    .from("leaves")
    .select("id, user_id, leave_type, reason, start_date, end_date, status")
    .eq("status", "approved")
    .lte("start_date", `${rangeEnd}T23:59:59.999Z`)
    .gte("end_date", `${rangeStart}T00:00:00.000Z`);
  if (filterByAdmin) {
    leavesQuery = leavesQuery.eq("user_id", adminId);
  }

  const holidaysQuery = supabase
    .from("holidays")
    .select("id, title, date")
    .gte("date", `${rangeStart}T00:00:00.000Z`)
    .lte("date", `${rangeEnd}T23:59:59.999Z`);

  let adminsQuery = supabase
    .from("admins")
    .select("id, name, email, role, status, doj, created_at, hybrid_enabled")
    .order("name", { ascending: true });
  if (filterByAdmin) {
    adminsQuery = adminsQuery.eq("id", adminId);
  }

  const [attendanceRows, leavesRes, holidaysRes, adminsRes] = await Promise.all([
    attendancePromise,
    leavesQuery,
    holidaysQuery,
    adminsQuery,
  ]);

  let adminsData = adminsRes.data || [];
  if (adminsRes.error && /doj|hybrid_enabled/i.test(String(adminsRes.error.message || ""))) {
    let fallbackAdminsQuery = supabase
      .from("admins")
      .select("id, name, email, role, status, created_at")
      .order("name", { ascending: true });
    if (filterByAdmin) fallbackAdminsQuery = fallbackAdminsQuery.eq("id", adminId);
    const retry = await fallbackAdminsQuery;
    if (retry.error) throw retry.error;
    adminsData = retry.data || [];
  } else if (adminsRes.error) {
    throw adminsRes.error;
  }

  if (leavesRes.error) {
    console.warn("Leaves lookup warning during export-full:", leavesRes.error.message);
  }
  if (holidaysRes.error) {
    console.warn("Holidays lookup warning during export-full:", holidaysRes.error.message);
  }

  // Holiday date map
  const holidayMap = new Map();
  for (const h of holidaysRes.data || []) {
    const dk = toDateKeyUTCOrIST(h.date);
    if (dk && dk >= rangeStart && dk <= rangeEnd) {
      holidayMap.set(dk, h.title || "Holiday");
    }
  }

  // Attendance lookup maps
  const attByAdminDate = new Map();
  const earliestLogByAdmin = new Map();
  const adminIdsWithActivity = new Set();

  for (const row of attendanceRows) {
    const sid = String(row.admin_id || "");
    if (!sid) continue;
    adminIdsWithActivity.add(sid);
    attByAdminDate.set(`${sid}::${row.date}`, row);
    const prevEarliest = earliestLogByAdmin.get(sid);
    if (!prevEarliest || row.date < prevEarliest) {
      earliestLogByAdmin.set(sid, row.date);
    }
  }

  // Approved leave lookup map (expanded across month dates)
  const leaveByAdminDate = new Map();
  for (const lv of leavesRes.data || []) {
    const sid = String(lv.user_id || "");
    if (!sid) continue;
    const lvStart = toDateKeyUTCOrIST(lv.start_date);
    const lvEnd = toDateKeyUTCOrIST(lv.end_date) || lvStart;
    if (!lvStart) continue;
    const clampedStart = lvStart < rangeStart ? rangeStart : lvStart;
    const clampedEnd = lvEnd > rangeEnd ? rangeEnd : lvEnd;
    for (const d of listDateStringsInclusive(clampedStart, clampedEnd)) {
      if (!isSundayDateStr(d) && !holidayMap.has(d)) {
        leaveByAdminDate.set(`${sid}::${d}`, {
          leaveType: lv.leave_type || "Leave",
          reason: lv.reason || "",
        });
        adminIdsWithActivity.add(sid);
      }
    }
  }

  // Build admin directory (include non-Supreme active staff, plus any admin with logs/leaves this month)
  const adminById = new Map();
  for (const adm of adminsData) {
    const sid = String(adm.id);
    const isSupreme = String(adm.role || "").toLowerCase() === "supreme";
    const isActive = !adm.status || String(adm.status).toLowerCase() === "active";
    if (filterByAdmin || (!isSupreme && (isActive || adminIdsWithActivity.has(sid))) || adminIdsWithActivity.has(sid)) {
      adminById.set(sid, adm);
    }
  }
  for (const row of attendanceRows) {
    const sid = String(row.admin_id || "");
    if (sid && !adminById.has(sid)) {
      adminById.set(sid, {
        id: sid,
        name: row.admin?.name || (row.name && row.name !== "Unknown" ? row.name : "") || "Staff Member",
        email: row.admin?.email || "",
        role: row.admin?.role || "Admin",
        created_at: row.created_at,
        doj: "",
      });
    }
  }

  const summary = [];
  const enrichedLogs = [];

  for (const [sid, adm] of adminById.entries()) {
    const employeeName =
      (adm.name && adm.name !== "Unknown" ? adm.name : null) ||
      adm.email ||
      "Staff Member";
    const employeeRole = adm.role || "Admin";
    const createdDate = toDateKeyUTCOrIST(adm.created_at);
    const dojDate = toDateKeyUTCOrIST(adm.doj);
    const earliestLogDate = earliestLogByAdmin.get(sid) || "";

    let startDate = rangeStart;
    if (createdDate && createdDate > startDate) startDate = createdDate;
    if (dojDate && dojDate >= rangeStart && dojDate <= rangeEnd && dojDate > startDate) {
      startDate = dojDate;
    }
    if (earliestLogDate && earliestLogDate < startDate) {
      startDate = earliestLogDate;
    }

    // Collect all dates to evaluate for this employee
    const candidateDates = new Set(listDateStringsInclusive(startDate, effectiveEnd));
    for (const row of attendanceRows) {
      if (String(row.admin_id) === sid && row.date) candidateDates.add(row.date);
    }
    for (const key of leaveByAdminDate.keys()) {
      if (key.startsWith(`${sid}::`)) {
        candidateDates.add(key.slice(sid.length + 2));
      }
    }

    const sortedDates = Array.from(candidateDates).sort();
    const stat = {
      adminId: sid,
      name: employeeName,
      email: adm.email || "",
      role: employeeRole,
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

    for (const dateStr of sortedDates) {
      const key = `${sid}::${dateStr}`;
      const row = attByAdminDate.get(key);
      const approvedLeave = leaveByAdminDate.get(key);
      const isHoliday = holidayMap.has(dateStr);
      const isSunday = isSundayDateStr(dateStr);

      if (row) {
        const dayLogs = Array.isArray(row.logs) ? row.logs : [];
        const isLeaveRow =
          String(row.status || "").toLowerCase() === "leave" ||
          dayLogs.some((l) => l.type === "LEAVE");
        const isAbsentRow = String(row.status || "").toLowerCase() === "absent";

        if (isLeaveRow) {
          if (workModeFilter) continue;
          stat.leave++;
          stat.totalDays++;
          enrichedLogs.push({
            _id: row.id,
            id: row.id,
            adminId: { _id: sid, id: sid, name: employeeName, email: adm.email || "", role: employeeRole },
            name: employeeName,
            date: dateStr,
            status: "Leave",
            workMode: "",
            logs: dayLogs,
            flags: ["Leave"],
            isLate: false,
            isEarly: false,
            isLogoutMissed: false,
            isInProgress: false,
            totalHours: 0,
            note: dayLogs.find((l) => l.type === "LEAVE")?.reason || approvedLeave?.reason || "Leave",
          });
          continue;
        }

        if (isAbsentRow) {
          if (workModeFilter) continue;
          stat.absent++;
          stat.totalDays++;
          enrichedLogs.push({
            _id: row.id,
            id: row.id,
            adminId: { _id: sid, id: sid, name: employeeName, email: adm.email || "", role: employeeRole },
            name: employeeName,
            date: dateStr,
            status: "Absent",
            workMode: "",
            logs: dayLogs,
            flags: [],
            isLate: false,
            isEarly: false,
            isLogoutMissed: false,
            isInProgress: false,
            totalHours: 0,
            note: "Marked Absent",
          });
          continue;
        }

        // Present day (legacy rows without work_mode default to WFO)
        const resolvedMode = resolveRecordWorkMode(row) || "WFO";
        if (workModeFilter && resolvedMode !== workModeFilter) continue;

        const inLogs = dayLogs
          .filter((l) => l.type === "IN" && safeParseDate(l.timestamp))
          .sort((a, b) => safeParseDate(a.timestamp) - safeParseDate(b.timestamp));
        const outLogs = dayLogs
          .filter((l) => l.type === "OUT" && safeParseDate(l.timestamp))
          .sort((a, b) => safeParseDate(a.timestamp) - safeParseDate(b.timestamp));

        const firstIn = inLogs.length > 0 ? safeParseDate(inLogs[0].timestamp) : null;
        const lastOut = outLogs.length > 0 ? safeParseDate(outLogs[outLogs.length - 1].timestamp) : null;

        const isLate = Boolean(firstIn && !isTimeBefore(firstIn, LATE_IN_HOURS, LATE_IN_MINUTES));
        const isEarly = Boolean(lastOut && isTimeBefore(lastOut, EARLY_OUT_HOURS, EARLY_OUT_MINUTES));
        const isInProgress = Boolean(firstIn && !lastOut && dateStr === todayIST);
        const isLogoutMissed = Boolean(firstIn && !lastOut && dateStr < todayIST);

        let dayHours = 0;
        if (firstIn && lastOut) {
          dayHours = Math.max(0, (lastOut.getTime() - firstIn.getTime()) / 3600000);
        } else if (isInProgress) {
          dayHours = Math.max(0, (now.getTime() - firstIn.getTime()) / 3600000);
        }

        const flags = [];
        if (isLate) flags.push("Late");
        if (isEarly) flags.push("Early");

        stat.presentDays++;
        stat.totalDays++;
        if (resolvedMode === "WFO") stat.wfoDays++;
        else if (resolvedMode === "WFH") stat.wfhDays++;
        if (isLate) stat.late++;
        if (isEarly) stat.early++;
        if (isLogoutMissed) stat.logoutMissed++;
        stat.totalHours += dayHours;

        enrichedLogs.push({
          _id: row.id,
          id: row.id,
          adminId: { _id: sid, id: sid, name: employeeName, email: adm.email || "", role: employeeRole },
          name: employeeName,
          date: dateStr,
          status: isLate ? "Late" : isEarly ? "Early" : "Present",
          workMode: resolvedMode,
          logs: dayLogs,
          flags,
          clockIn: firstIn ? firstIn.toISOString() : null,
          clockOut: lastOut ? lastOut.toISOString() : null,
          isLate,
          isEarly,
          isLogoutMissed,
          isInProgress,
          totalHours: Number(dayHours.toFixed(2)),
          lateInReason: isLate ? inLogs[0]?.reason || "" : "",
          earlyOutReason: isEarly ? outLogs[outLogs.length - 1]?.reason || "" : "",
          note: isInProgress
            ? "Shift in progress (live hours)"
            : isLogoutMissed
              ? "Logout missed"
              : "",
        });
      } else if (!workModeFilter) {
        if (approvedLeave) {
          stat.leave++;
          stat.totalDays++;
          enrichedLogs.push({
            _id: `leave-${sid}-${dateStr}`,
            id: `leave-${sid}-${dateStr}`,
            adminId: { _id: sid, id: sid, name: employeeName, email: adm.email || "", role: employeeRole },
            name: employeeName,
            date: dateStr,
            status: "Leave",
            workMode: "",
            logs: [],
            flags: ["Leave"],
            clockIn: null,
            clockOut: null,
            isLate: false,
            isEarly: false,
            isLogoutMissed: false,
            isInProgress: false,
            totalHours: 0,
            note: `Approved Leave (${approvedLeave.leaveType})${approvedLeave.reason ? `: ${approvedLeave.reason}` : ""}`,
          });
        } else if (!isSunday && !isHoliday && dateStr >= startDate && dateStr < todayIST) {
          stat.absent++;
          stat.totalDays++;
          enrichedLogs.push({
            _id: `absent-${sid}-${dateStr}`,
            id: `absent-${sid}-${dateStr}`,
            adminId: { _id: sid, id: sid, name: employeeName, email: adm.email || "", role: employeeRole },
            name: employeeName,
            date: dateStr,
            status: "Absent",
            workMode: "",
            logs: [],
            flags: [],
            clockIn: null,
            clockOut: null,
            isLate: false,
            isEarly: false,
            isLogoutMissed: false,
            isInProgress: false,
            totalHours: 0,
            note: "No punch recorded",
          });
        }
      }
    }

    stat.totalHours = Number(stat.totalHours.toFixed(2));
    if (filterByAdmin || stat.totalDays > 0) {
      summary.push(stat);
    }
  }

  summary.sort((a, b) => a.name.localeCompare(b.name));
  enrichedLogs.sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    return a.name.localeCompare(b.name);
  });

  return {
    logs: enrichedLogs,
    summary,
    meta: {
      month: range.month,
      fromDate: rangeStart,
      toDate: rangeEnd,
      displayRange: `${formatDateDMY(rangeStart)} - ${formatDateDMY(rangeEnd)}`,
      workMode: workModeFilter || "all",
      today: todayIST,
      generatedAt: now.toISOString(),
      holidays: Array.from(holidayMap.keys()).sort(),
      employeeCount: summary.length,
    },
  };
};

export const exportFullMonth = async (req, res) => {
  try {
    const callerRole = req.admin?.role || req.admin?.roleName;

    if (callerRole?.toLowerCase() !== "supreme") {
      return res.status(403).json({ message: "Forbidden" });
    }

    const { month, fromDate, toDate, adminId, workMode } = req.query;
    const range = resolveDateRange({ fromDate, toDate, month });
    if (range.error) {
      return res.status(400).json({ message: range.error });
    }

    const result = await buildMonthlyAttendanceExport({
      fromDate: range.rangeStart,
      toDate: range.rangeEnd,
      adminId: adminId || "all",
      workMode: workMode || "",
    });

    return res.json(result);
  } catch (err) {
    console.error("Export-full error:", err);
    const status = err?.statusCode || 500;
    return res.status(status).json({ message: err?.statusCode ? err.message : "Export failed" });
  }
};
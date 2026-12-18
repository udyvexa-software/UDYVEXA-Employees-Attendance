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
export const getReport = async (req, res) => {
  try {
    const callerRole = req.admin?.role || req.admin?.roleName || null;

    if (callerRole?.toLowerCase() !== "supreme") {
      return res.status(403).json({ message: "Forbidden" });
    }

    const { adminId, month, page = 1, limit = 10, workMode } = req.query;
    if (!month || !/^\d{4}-\d{2}$/.test(String(month)))
      return res.status(400).json({ message: "Valid month required (YYYY-MM)" });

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
        .like("date", `${month}%`);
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
        .select("*, admin:admins(id, name, email)", { count: "exact" });
      query = query.like("date", `${month}%`);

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

    // Fetch full-month status/logs for accurate summary counts across all pages
    let summaryQuery = supabase
      .from("attendances")
      .select("date, status, work_mode, logs")
      .like("date", `${month}%`);
    if (adminId && adminId !== "all") {
      summaryQuery = summaryQuery.eq("admin_id", adminId);
    }
    let { data: summaryDocs, error: summaryErr } = await summaryQuery;
    if (isMissingWorkModeColumnError(summaryErr)) {
      let fallbackSummaryQuery = supabase
        .from("attendances")
        .select("date, status, logs")
        .like("date", `${month}%`);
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

export const exportFullMonth = async (req, res) => {
  try {
    const callerRole = req.admin?.role || req.admin?.roleName;

    if (callerRole?.toLowerCase() !== "supreme") {
      return res.status(403).json({ message: "Forbidden" });
    }

    const { month, adminId } = req.query;
    if (!month || !/^\d{4}-\d{2}$/.test(String(month))) {
      return res.status(400).json({ message: "Valid month required (YYYY-MM)" });
    }

    let query = supabase
      .from("attendances")
      .select("*, admin:admins(id, name, email, role)")
      .like("date", `${month}%`);

    if (adminId && adminId !== "all") {
      query = query.eq("admin_id", adminId);
    }

    const { data: logs, error } = await query.order("date", { ascending: true });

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

    return res.json({ logs: formatted });
  } catch (err) {
    console.error("Export-full error:", err);
    return res.status(500).json({ message: "Export failed" });
  }
};
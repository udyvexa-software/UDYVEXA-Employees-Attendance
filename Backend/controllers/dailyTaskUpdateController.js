import { supabase } from "../config/supabaseClient.js";
import { generateExcel } from "../utils/excelExportHelper.js";

const DEFAULT_SUPREME_ID = "9f9a6dce-b328-4197-a1d0-c4956ae11eec";
const DEFAULT_SUPREME_NAME = "UDYVEXA Super Admin (Supreme)";

const formatDailyUpdate = (u) => {
  if (!u) return null;
  const adminInfo = typeof u.admin === "object" ? u.admin : null;

  let details = {};
  if (u.summary && typeof u.summary === "string") {
    try {
      if (u.summary.trim().startsWith("{")) {
        details = JSON.parse(u.summary);
      }
    } catch (e) {
      // Not JSON
    }
  }

  let assignedBy = details.assignedBy || u.assigned_by || u.assignedBy || DEFAULT_SUPREME_NAME;
  if (assignedBy === "UDYVEXA Super Admin" || assignedBy === "Aspire Super Admin" || assignedBy === "Admin") {
    assignedBy = DEFAULT_SUPREME_NAME;
  }
  const assignedById = details.assignedById || details.assigned_by_id || DEFAULT_SUPREME_ID;
  const taskDetails = details.taskDetails || u.task_details || u.taskDetails || u.summary || "";
  const comments = details.comments || u.comments || "";

  return {
    _id: u.id,
    id: u.id,
    adminId: adminInfo ? { _id: adminInfo.id, id: adminInfo.id, name: adminInfo.name } : { _id: u.user_id, id: u.user_id, name: "User" },
    date: u.date,
    assignedBy,
    assignedById,
    taskDetails,
    summary: taskDetails,
    comments,
    createdBy: u.user_id,
    createdAt: u.created_at,
    updatedAt: u.updated_at,
  };
};

export const createDailyUpdate = async (req, res) => {
  try {
    const { date, assignedBy, assignedById, taskDetails, comments, summary } = req.body;
    const adminId = req.admin?.id || req.admin?._id;

    // Resolve real Supreme Admin record from Supabase
    let supremeAdminId = assignedById;
    try {
      const { data: supremeData } = await supabase
        .from("admins")
        .select("id, name, role")
        .eq("role", "Supreme")
        .limit(1)
        .maybeSingle();

      if (supremeData) {
        supremeAdminId = supremeData.id;
      }
    } catch (lookupErr) {
      console.warn("Supreme Admin lookup warning:", lookupErr.message);
    }

    if (!supremeAdminId) {
      supremeAdminId = DEFAULT_SUPREME_ID;
    }

    const parsedDate = date ? new Date(date) : new Date();
    if (isNaN(parsedDate.getTime())) {
      return res.status(400).json({ message: "Invalid date format" });
    }

    const taskText = taskDetails || summary || "";
    const resolvedAssignedBy =
      assignedBy && String(assignedBy).trim()
        ? String(assignedBy).trim()
        : DEFAULT_SUPREME_NAME;
    const payloadSummary = JSON.stringify({
      assignedBy: resolvedAssignedBy,
      assignedById: supremeAdminId,
      taskDetails: taskText,
      comments: comments || "",
    });

    const { data: created, error } = await supabase
      .from("daily_task_updates")
      .insert([
        {
          user_id: adminId,
          summary: payloadSummary,
          date: parsedDate.toISOString(),
        },
      ])
      .select("*, admin:admins(id, name)")
      .single();

    if (error) {
      return res.status(500).json({ message: error.message });
    }

    res.status(201).json(formatDailyUpdate(created));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getDailyUpdates = async (req, res) => {
  try {
    const adminId = req.admin?.id || req.admin?._id;
    const { page, limit } = req.query;

    let query = supabase
      .from("daily_task_updates")
      .select("*, admin:admins(id, name)", { count: page && limit ? "exact" : undefined })
      .eq("user_id", adminId)
      .order("date", { ascending: false })
      .order("created_at", { ascending: false });

    if (page && limit) {
      const pageNum = Math.max(1, parseInt(page, 10) || 1);
      const limitNum = Math.max(1, parseInt(limit, 10) || 10);
      const from = (pageNum - 1) * limitNum;
      const to = from + limitNum - 1;

      const { data: updates, count, error } = await query.range(from, to);
      if (error) throw error;

      return res.json({
        updates: (updates || []).map(formatDailyUpdate),
        meta: {
          page: pageNum,
          pageSize: limitNum,
          total: count || 0,
          totalPages: Math.max(1, Math.ceil((count || 0) / limitNum)),
        },
      });
    }

    const { data: updates, error } = await query;

    if (error) throw error;
    res.json((updates || []).map(formatDailyUpdate));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getAllDailyUpdates = async (req, res) => {
  try {
    if (req.admin?.role !== "Supreme") {
      console.warn(`[DailyUpdates Diagnostic] Unauthorized access attempt by role: ${req.admin?.role}`);
      return res.status(403).json({ message: "Not authorized" });
    }

    const { adminId, startDate, endDate } = req.query;
    console.log(`[DailyUpdates Diagnostic] Query received: adminId='${adminId || ""}', startDate='${startDate || ""}', endDate='${endDate || ""}'`);

    let query = supabase.from("daily_task_updates").select("*, admin:admins(id, name)");

    if (adminId && adminId !== "all" && adminId !== "undefined" && adminId !== "null" && adminId.trim() !== "") {
      query = query.eq("user_id", adminId.trim());
    }

    if (startDate && startDate.trim() !== "") {
      const d = new Date(startDate.includes("T") ? startDate : `${startDate}T00:00:00.000Z`);
      if (!isNaN(d.getTime())) {
        query = query.gte("date", d.toISOString());
      }
    }
    if (endDate && endDate.trim() !== "") {
      const d = new Date(endDate.includes("T") ? endDate : `${endDate}T23:59:59.999Z`);
      if (!isNaN(d.getTime())) {
        query = query.lte("date", d.toISOString());
      }
    }

    const { data: updates, error } = await query.order("date", { ascending: false });
    if (error) {
      console.error("[DailyUpdates Diagnostic] Supabase query error:", error);
      throw error;
    }

    const formatted = (updates || []).map(formatDailyUpdate);
    console.log(`[DailyUpdates Diagnostic] Returning ${formatted.length} records. (adminId='${adminId || "ALL"}')`);
    res.json(formatted);
  } catch (error) {
    console.error("[DailyUpdates Diagnostic] Server error:", error.message);
    res.status(500).json({ message: error.message });
  }
};

export const updateDailyUpdate = async (req, res) => {
  try {
    const { id } = req.params;
    const { date, assignedBy, assignedById, taskDetails, comments, summary } = req.body;
    const adminId = req.admin?.id || req.admin?._id;
    const isSupreme = req.admin?.role === "Supreme";

    let finalAssignedBy = assignedBy;
    if (!finalAssignedBy || finalAssignedBy === "UDYVEXA Super Admin" || finalAssignedBy === "Aspire Super Admin" || finalAssignedBy === "Admin") {
      finalAssignedBy = DEFAULT_SUPREME_NAME;
    }
    const finalAssignedById = assignedById || DEFAULT_SUPREME_ID;

    const taskText = taskDetails || summary || "";
    const payloadSummary = JSON.stringify({
      assignedBy: finalAssignedBy,
      assignedById: finalAssignedById,
      taskDetails: taskText,
      comments: comments || "",
    });

    const updatePayload = {
      summary: payloadSummary,
      updated_at: new Date().toISOString(),
    };

    if (date) {
      const d = new Date(date.includes("T") ? date : `${date}T00:00:00.000Z`);
      if (!isNaN(d.getTime())) {
        updatePayload.date = d.toISOString();
      }
    }

    let query = supabase
      .from("daily_task_updates")
      .update(updatePayload)
      .eq("id", id);

    if (!isSupreme) {
      query = query.eq("user_id", adminId);
    }

    const { data: updated, error } = await query
      .select("*, admin:admins(id, name)")
      .single();

    if (error || !updated) {
      console.error("[DailyUpdates Error] updateDailyUpdate failed:", error);
      return res.status(404).json({ message: "Update not found or not authorized" });
    }

    res.json(formatDailyUpdate(updated));
  } catch (error) {
    console.error("[DailyUpdates Error] updateDailyUpdate server error:", error);
    res.status(500).json({ message: error.message });
  }
};

export const deleteDailyUpdate = async (req, res) => {
  try {
    const { id } = req.params;
    const adminId = req.admin?.id || req.admin?._id;
    const isSupreme = req.admin?.role === "Supreme";

    let query = supabase.from("daily_task_updates").delete().eq("id", id);
    if (!isSupreme) {
      query = query.eq("user_id", adminId);
    }

    const { data: deleted, error } = await query.select("id").maybeSingle();
    if (error) throw error;
    if (!deleted) {
      return res.status(404).json({ message: "Daily update not found or not authorized" });
    }

    res.json({ message: "Daily update deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const exportDailyUpdates = async (req, res) => {
  try {
    if (req.admin?.role !== "Supreme") {
      return res.status(403).json({ message: "Not authorized" });
    }

    const { adminId, startDate, endDate } = req.query;

    let query = supabase.from("daily_task_updates").select("*, admin:admins(id, name)");

    if (adminId && adminId !== "all" && adminId !== "undefined" && adminId !== "null" && adminId.trim() !== "") {
      query = query.eq("user_id", adminId.trim());
    }
    if (startDate && startDate.trim() !== "") {
      const d = new Date(startDate.includes("T") ? startDate : `${startDate}T00:00:00.000Z`);
      if (!isNaN(d.getTime())) {
        query = query.gte("date", d.toISOString());
      }
    }
    if (endDate && endDate.trim() !== "") {
      const d = new Date(endDate.includes("T") ? endDate : `${endDate}T23:59:59.999Z`);
      if (!isNaN(d.getTime())) {
        query = query.lte("date", d.toISOString());
      }
    }

    const { data: updates, error } = await query.order("date", { ascending: false });
    if (error) throw error;

    const formattedList = (updates || []).map(formatDailyUpdate);
    const data = formattedList.map((update) => ({
      Date: update.date ? new Date(update.date).toLocaleDateString() : "",
      Name: update.adminId?.name || "User",
      "Assigned By": update.assignedBy || "",
      "Task Details": update.taskDetails || "",
      Comments: update.comments || "",
    }));

    const headers = ["Date", "Name", "Assigned By", "Task Details", "Comments"];

    const excelBuffer = await generateExcel(
      "Daily Task Updates",
      headers,
      data
    );

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.setHeader(
      "Content-Disposition",
      "attachment; filename=daily_task_updates.xlsx"
    );
    res.send(excelBuffer);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
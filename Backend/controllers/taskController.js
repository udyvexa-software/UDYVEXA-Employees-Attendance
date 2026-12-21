import { supabase } from "../config/supabaseClient.js";
import { createNotificationHelper } from "./notificationController.js";
import { emitTaskRealtimeEvent, sendRealtimeUserEvent } from "../services/realtimeService.js";
import { canManageTasks, getTeamMemberIds } from "../utils/teamLeadHelper.js";

const parseTaskDescription = (rawDescription) => {
  let text = rawDescription || "";
  let deliveryType = "immediate";
  let scheduledAt = null;
  let sentAt = null;

  if (typeof rawDescription === "string" && rawDescription.trim().startsWith("{")) {
    try {
      const parsed = JSON.parse(rawDescription);
      if (parsed && typeof parsed === "object") {
        text = parsed.text !== undefined ? parsed.text : rawDescription;
        deliveryType = parsed.deliveryType || "immediate";
        scheduledAt = parsed.scheduledAt || null;
        sentAt = parsed.sentAt || null;
      }
    } catch {
      // Fallback to original text if JSON parse fails
    }
  }

  return { text, deliveryType, scheduledAt, sentAt };
};

export const formatTaskRecord = async (tasks) => {
  if (!Array.isArray(tasks) || tasks.length === 0) return [];

  const adminIds = new Set();
  tasks.forEach((t) => {
    if (t.assigned_to) adminIds.add(t.assigned_to);
    if (t.assigned_by) adminIds.add(t.assigned_by);
    const requests = Array.isArray(t.requests) ? t.requests : [];
    requests.forEach((r) => {
      if (r && r.requestedBy) adminIds.add(typeof r.requestedBy === "object" ? r.requestedBy.id || r.requestedBy._id : r.requestedBy);
    });
  });

  const { data: admins } = adminIds.size > 0
    ? await supabase.from("admins").select("id, name, role, email").in("id", Array.from(adminIds))
    : { data: [] };

  const adminMap = new Map((admins || []).map((a) => [a.id, { _id: a.id, id: a.id, name: a.name, role: a.role, email: a.email }]));

  return tasks.map((t) => {
    const requests = Array.isArray(t.requests) ? t.requests : [];
    const formattedRequests = requests.map((r) => {
      const reqUserId = typeof r.requestedBy === "object" ? r.requestedBy.id || r.requestedBy._id : r.requestedBy;
      const userObj = adminMap.get(reqUserId);
      return {
        _id: r._id || r.id || Math.random().toString(36).slice(2, 9),
        id: r._id || r.id,
        message: r.message || "",
        requestedBy: userObj || (typeof r.requestedBy === "object" ? r.requestedBy : { _id: reqUserId, id: reqUserId, name: "User" }),
        requestedByModel: r.requestedByModel || "Admin",
        read: r.read || false,
        readBySupreme: r.readBySupreme || false,
        readByNormal: r.readByNormal || false,
        createdAt: r.createdAt || r.created_at,
      };
    });

    const assignedToObj = adminMap.get(t.assigned_to) || (t.assigned_to ? { _id: t.assigned_to, id: t.assigned_to, name: "Admin" } : { name: "N/A" });
    const assignedByObj = adminMap.get(t.assigned_by) || (t.assigned_by ? { _id: t.assigned_by, id: t.assigned_by, name: "Admin" } : { name: "Supreme Admin" });

    const commentsList = formattedRequests.map((r) => r.message).filter(Boolean);
    const latestComment = commentsList.length > 0 ? commentsList[commentsList.length - 1] : "";

    const {
      text: parsedDescription,
      deliveryType,
      scheduledAt,
      sentAt,
    } = parseTaskDescription(t.description);

    return {
      _id: t.id,
      id: t.id,
      title: t.title || "Untitled Task",
      description: parsedDescription,
      rawDescription: t.description || "",
      deliveryType,
      scheduledAt,
      sentAt,
      assignedTo: assignedToObj,
      assignedBy: assignedByObj,
      dueDate: t.due_date || t.dueDate,
      priority: t.priority || "Low",
      status: t.status || "Pending",
      isNew: t.is_new ?? t.isNew ?? true,
      requests: formattedRequests,
      comments: commentsList,
      latestComment: latestComment || "No comments",
      createdAt: t.created_at || t.createdAt,
      updatedAt: t.updated_at || t.updatedAt,
    };
  });
};

export const createTask = async (req, res) => {
  try {
    const { title, description, assignedTo, dueDate, priority, deliveryType, scheduleDate, scheduleTime, scheduledAt } = req.body;
    const assignedBy = req.admin?.id || req.admin?._id;
    const isSupreme = req.admin?.role === "Supreme";

    if (!canManageTasks(req.admin)) {
      return res.status(403).json({
        message: "Forbidden: Only Super Admin or authorized Team Leads can assign tasks",
      });
    }

    if (!title || !title.trim()) {
      return res.status(400).json({ message: "Task title is required" });
    }
    if (!assignedTo) {
      return res.status(400).json({ message: "Assigned To user is required" });
    }
    if (!dueDate) {
      return res.status(400).json({ message: "Due date is required" });
    }

    if (!isSupreme) {
      const allowedMemberIds = await getTeamMemberIds(assignedBy);
      if (!allowedMemberIds.includes(String(assignedTo).trim())) {
        return res.status(403).json({
          message: "Forbidden: You can only assign tasks to your assigned team candidates",
        });
      }
    }

    const isScheduled = deliveryType === "scheduled";
    let calculatedScheduledAt = null;

    if (isScheduled) {
      if (scheduledAt) {
        calculatedScheduledAt = new Date(scheduledAt).toISOString();
      } else if (scheduleDate && scheduleTime) {
        calculatedScheduledAt = new Date(`${scheduleDate}T${scheduleTime}`).toISOString();
      } else {
        return res.status(400).json({ message: "Schedule Date and Schedule Time are required for scheduled tasks" });
      }

      const scheduledTimeMs = new Date(calculatedScheduledAt).getTime();
      if (isNaN(scheduledTimeMs)) {
        return res.status(400).json({ message: "Invalid schedule date or time format" });
      }

      if (scheduledTimeMs <= Date.now()) {
        return res.status(400).json({ message: "Scheduled date and time must be in the future" });
      }
    }

    const descriptionText = description ? description.trim() : "";
    const formattedDescriptionObj = {
      text: descriptionText,
      deliveryType: isScheduled ? "scheduled" : "immediate",
      scheduledAt: isScheduled ? calculatedScheduledAt : null,
      sentAt: isScheduled ? null : new Date().toISOString(),
    };

    const taskStatus = isScheduled ? "SCHEDULED" : "Pending";

    const { data: created, error } = await supabase
      .from("tasks")
      .insert([
        {
          title: title.trim(),
          description: JSON.stringify(formattedDescriptionObj),
          assigned_to: assignedTo,
          assigned_by: assignedBy,
          due_date: new Date(dueDate).toISOString(),
          priority: priority || "Low",
          status: taskStatus,
          is_new: !isScheduled,
          requests: [],
        },
      ])
      .select()
      .single();

    if (error) {
      return res.status(500).json({ message: "Task creation failed", error: error.message });
    }

    // Only send notification immediately if sending immediately
    if (!isScheduled && String(assignedBy) !== String(assignedTo)) {
      try {
        await createNotificationHelper({
          title: `New Task Assigned: ${title}`,
          message: `You have been assigned a new task: ${title}`,
          type: "task_assigned",
          sender: assignedBy,
          recipient: assignedTo,
          targetTab: "tasks",
          targetId: created.id,
        });
      } catch (notifErr) {
        console.error("Task notification error:", notifErr);
      }
    }

    const [populated] = await formatTaskRecord([created]);
    await emitTaskRealtimeEvent({
      type: isScheduled ? "TASK_SCHEDULED" : "TASK_CREATED",
      task: populated,
    });
    res.status(201).json(populated);
  } catch (err) {
    console.error("Create task error:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

export const getTasks = async (req, res) => {
  try {
    const currentUserId = req.admin?.id || req.admin?._id;
    const { type } = req.query;

    let query = supabase.from("tasks").select("*");

    if (req.admin?.role === "Supreme") {
      if (type === "assigned_by") {
        query = query.eq("assigned_by", currentUserId);
      } else if (type === "assigned_to") {
        query = query.eq("assigned_to", currentUserId);
      }
      // If no type specified for Supreme, get all tasks
    } else {
      if (type === "assigned_by") {
        if (!req.admin?.isTeamLead) {
          return res.json({ data: [] });
        }
        query = query.eq("assigned_by", currentUserId);
      } else {
        query = query.eq("assigned_to", currentUserId).neq("status", "SCHEDULED");
      }
    }

    const { data: tasks, error } = await query.order("created_at", { ascending: false });

    if (error) throw error;

    const formatted = await formatTaskRecord(tasks || []);
    res.json({ data: formatted });
  } catch (err) {
    console.error("Get tasks error:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

export const getTaskById = async (req, res) => {
  try {
    const { id } = req.params;
    const currentUserId = req.admin?.id || req.admin?._id;
    const userRole = req.admin?.role;

    const { data: task, error } = await supabase
      .from("tasks")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error || !task) {
      return res.status(404).json({ message: "Task not found" });
    }

    if (!isTaskParticipant(task, currentUserId, userRole)) {
      return res.status(403).json({ message: "Forbidden: Not authorized to view this task" });
    }

    const [populated] = await formatTaskRecord([task]);
    return res.json(populated);
  } catch (err) {
    console.error("Get task by id error:", err);
    return res.status(500).json({ message: "Server error", error: err.message });
  }
};

const ALLOWED_TASK_STATUSES = ["Pending", "In Progress", "Completed", "Delayed"];
const ALLOWED_PRIORITIES = ["Low", "Medium", "High"];

const isTaskParticipant = (task, userId, role) => {
  if (role === "Supreme") return true;
  if (!task || !userId) return false;
  return (
    String(task.assigned_to) === String(userId) ||
    String(task.assigned_by) === String(userId)
  );
};

export const updateTask = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      title,
      description,
      assignedTo,
      dueDate,
      priority,
      status,
      deliveryType,
      scheduleDate,
      scheduleTime,
      scheduledAt,
    } = req.body || {};
    const currentUserId = req.admin?.id || req.admin?._id;
    const isSupreme = req.admin?.role === "Supreme";

    if (!canManageTasks(req.admin)) {
      return res.status(403).json({
        message: "Forbidden: Only Super Admin or authorized Team Leads can edit tasks",
      });
    }

    const { data: existingTask, error: fetchErr } = await supabase
      .from("tasks")
      .select("*")
      .eq("id", id)
      .single();

    if (fetchErr || !existingTask) {
      return res.status(404).json({ message: "Task not found" });
    }

    if (!isSupreme && String(existingTask.assigned_by) !== String(currentUserId)) {
      return res.status(403).json({
        message: "Forbidden: Team Leads can only edit tasks they assigned",
      });
    }

    if (!title || !String(title).trim()) {
      return res.status(400).json({ message: "Task title is required" });
    }
    if (!assignedTo) {
      return res.status(400).json({ message: "Assigned To user is required" });
    }
    if (!isSupreme) {
      const allowedMemberIds = await getTeamMemberIds(currentUserId);
      if (!allowedMemberIds.includes(String(assignedTo).trim())) {
        return res.status(403).json({
          message: "Forbidden: You can only assign tasks to your assigned team candidates",
        });
      }
    }
    if (!dueDate || isNaN(new Date(dueDate).getTime())) {
      return res.status(400).json({ message: "Valid due date is required" });
    }

    const nextPriority = priority || existingTask.priority || "Low";
    if (!ALLOWED_PRIORITIES.includes(nextPriority)) {
      return res.status(400).json({ message: "Invalid priority value" });
    }

    const existingMeta = parseTaskDescription(existingTask.description);
    const wasScheduled = existingTask.status === "SCHEDULED";

    let nextStatus = existingTask.status;
    let nextIsNew = existingTask.is_new;
    let nextDeliveryType = existingMeta.deliveryType || "immediate";
    let nextScheduledAt = existingMeta.scheduledAt || null;
    let nextSentAt = existingMeta.sentAt || existingTask.created_at || new Date().toISOString();

    if (wasScheduled) {
      const requestedDelivery = deliveryType || existingMeta.deliveryType || "scheduled";
      if (requestedDelivery === "scheduled") {
        let calculatedScheduledAt = existingMeta.scheduledAt || null;
        if (scheduledAt) {
          calculatedScheduledAt = new Date(scheduledAt).toISOString();
        } else if (scheduleDate && scheduleTime) {
          calculatedScheduledAt = new Date(`${scheduleDate}T${scheduleTime}`).toISOString();
        }

        const scheduledTimeMs = calculatedScheduledAt ? new Date(calculatedScheduledAt).getTime() : NaN;
        if (isNaN(scheduledTimeMs)) {
          return res.status(400).json({ message: "Schedule Date and Schedule Time are required for scheduled tasks" });
        }
        if (scheduledTimeMs <= Date.now()) {
          return res.status(400).json({ message: "Scheduled date and time must be in the future" });
        }

        nextDeliveryType = "scheduled";
        nextScheduledAt = calculatedScheduledAt;
        nextSentAt = null;
        nextStatus = "SCHEDULED";
        nextIsNew = false;
      } else {
        nextDeliveryType = "immediate";
        nextScheduledAt = null;
        nextSentAt = new Date().toISOString();
        nextStatus = status && ALLOWED_TASK_STATUSES.includes(status) ? status : "Pending";
        nextIsNew = true;
      }
    } else if (status) {
      if (!ALLOWED_TASK_STATUSES.includes(status)) {
        return res.status(400).json({ message: "Invalid task status" });
      }
      nextStatus = status;
    }

    const updatedDescriptionObj = {
      text: description !== undefined ? String(description).trim() : existingMeta.text,
      deliveryType: nextDeliveryType,
      scheduledAt: nextScheduledAt,
      sentAt: nextSentAt,
    };

    const nowIso = new Date().toISOString();
    const { data: updated, error } = await supabase
      .from("tasks")
      .update({
        title: String(title).trim(),
        description: JSON.stringify(updatedDescriptionObj),
        assigned_to: assignedTo,
        due_date: new Date(dueDate).toISOString(),
        priority: nextPriority,
        status: nextStatus,
        is_new: nextIsNew,
        updated_at: nowIso,
      })
      .eq("id", id)
      .select()
      .single();

    if (error || !updated) {
      return res.status(500).json({ message: "Task update failed", error: error?.message });
    }

    const assigneeChanged = String(existingTask.assigned_to) !== String(updated.assigned_to);
    if (nextStatus !== "SCHEDULED" && String(currentUserId) !== String(updated.assigned_to)) {
      try {
        await createNotificationHelper({
          title: assigneeChanged
            ? `New Task Assigned: ${updated.title}`
            : `Task Updated: ${updated.title}`,
          message: assigneeChanged
            ? `You have been assigned a task: ${updated.title}`
            : `Task "${updated.title}" has been updated by ${req.admin?.name || "Admin"}.`,
          type: "task_assigned",
          sender: currentUserId,
          recipient: updated.assigned_to,
          targetTab: "tasks",
          targetId: updated.id,
        });
      } catch (notifErr) {
        console.error("Task update notification error:", notifErr);
      }
    }

    const [populated] = await formatTaskRecord([updated]);

    if (assigneeChanged && existingTask.assigned_to) {
      await sendRealtimeUserEvent(existingTask.assigned_to, "TASK_EVENT", {
        type: "TASK_DELETED",
        task: { id: existingTask.id, _id: existingTask.id },
        timestamp: nowIso,
      });
    }

    await emitTaskRealtimeEvent({
      type: nextStatus === "SCHEDULED" ? "TASK_SCHEDULED" : "TASK_UPDATED",
      task: populated,
    });

    res.json({ message: "Task updated successfully", task: populated });
  } catch (err) {
    console.error("Update task error:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

export const updateTaskStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body || {};
    const currentUserId = req.admin?.id || req.admin?._id;
    const currentUserName = req.admin?.name || "Admin";
    const userRole = req.admin?.role;

    if (!status || !ALLOWED_TASK_STATUSES.includes(status)) {
      return res.status(400).json({ message: "Invalid task status" });
    }

    const { data: existingTask, error: fetchErr } = await supabase
      .from("tasks")
      .select("*")
      .eq("id", id)
      .single();

    if (fetchErr || !existingTask) {
      return res.status(404).json({ message: "Task not found" });
    }

    if (!isTaskParticipant(existingTask, currentUserId, userRole)) {
      return res.status(403).json({ message: "Forbidden: Not authorized to update this task" });
    }

    if (existingTask.status === "SCHEDULED") {
      return res.status(400).json({ message: "Cannot change status of a scheduled task before delivery" });
    }

    const { data: updated, error } = await supabase
      .from("tasks")
      .update({ status, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select()
      .single();

    if (error || !updated) {
      return res.status(404).json({ message: "Task not found" });
    }

    // Notify the counterpart of the status update
    const isAssignee = String(currentUserId) === String(updated.assigned_to);
    const targetRecipient = isAssignee ? updated.assigned_by : updated.assigned_to;

    if (targetRecipient && String(targetRecipient) !== String(currentUserId)) {
      try {
        await createNotificationHelper({
          title: `Task Status Updated: ${updated.title}`,
          message: `Task "${updated.title}" status changed to "${status}" by ${currentUserName}.`,
          type: "task_status_changed",
          sender: currentUserId,
          recipient: targetRecipient,
          targetTab: "tasks",
          targetId: updated.id,
        });
      } catch (notifErr) {
        console.error("Task status update notification error:", notifErr);
      }
    }

    const [populated] = await formatTaskRecord([updated]);
    await emitTaskRealtimeEvent({
      type: "TASK_UPDATED",
      task: populated,
    });
    res.json({ message: "Task status updated", task: populated });
  } catch (err) {
    console.error("Update task status error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

export const deleteTask = async (req, res) => {
  try {
    const { id } = req.params;
    const currentUserId = req.admin?.id || req.admin?._id;
    const userRole = req.admin?.role;

    const { data: task, error: fetchErr } = await supabase
      .from("tasks")
      .select("id, assigned_by, assigned_to")
      .eq("id", id)
      .single();

    if (fetchErr || !task) {
      return res.status(404).json({ message: "Task not found" });
    }

    const isSupreme = req.admin?.role === "Supreme";

    if (!isSupreme && (!req.admin?.isTeamLead || String(task.assigned_by) !== String(currentUserId))) {
      return res.status(403).json({ message: "Forbidden: Not authorized to delete this task" });
    }

    const { error } = await supabase.from("tasks").delete().eq("id", id);
    if (error) throw error;

    await emitTaskRealtimeEvent({
      type: "TASK_DELETED",
      task: { id: task.id, _id: task.id, assigned_by: task.assigned_by, assigned_to: task.assigned_to },
    });

    res.json({ message: "Task deleted successfully" });
  } catch (err) {
    console.error("Delete task error:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

export const addTaskRequest = async (req, res) => {
  try {
    const { id } = req.params;
    const { message } = req.body;
    const currentUserId = req.admin?.id || req.admin?._id;
    const isSupreme = req.admin?.role === "Supreme";

    if (!message || !message.trim()) {
      return res.status(400).json({ message: "Message is required" });
    }

    const { data: task, error: fetchErr } = await supabase
      .from("tasks")
      .select("*")
      .eq("id", id)
      .single();

    if (fetchErr || !task) {
      return res.status(404).json({ message: "Task not found" });
    }

    if (!isTaskParticipant(task, currentUserId, req.admin?.role)) {
      return res.status(403).json({ message: "Forbidden: Not authorized to message on this task" });
    }

    const requests = Array.isArray(task.requests) ? [...task.requests] : [];
    const newRequest = {
      _id: Math.random().toString(36).slice(2, 11),
      message: message.trim(),
      requestedBy: currentUserId,
      requestedByModel: isSupreme ? "SupremeAdmin" : "Admin",
      read: false,
      readBySupreme: isSupreme,
      readByNormal: !isSupreme,
      createdAt: new Date().toISOString(),
    };

    requests.push(newRequest);

    const { data: updatedTask, error: updateErr } = await supabase
      .from("tasks")
      .update({ requests, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select()
      .single();

    if (updateErr) throw updateErr;

    const isAssignee = String(currentUserId) === String(task.assigned_to);
    const receiverId = isAssignee ? task.assigned_by : task.assigned_to;

    if (receiverId && String(receiverId) !== String(currentUserId)) {
      try {
        await createNotificationHelper({
          title: `Task Message: ${task.title}`,
          message: `${req.admin.name || "User"}: ${message.trim()}`,
          type: "task_request",
          sender: currentUserId,
          recipient: receiverId,
          targetTab: "tasks",
          targetId: task.id,
        });
      } catch (notifErr) {
        console.error("Task message notification error:", notifErr);
      }
    }

    const [populated] = await formatTaskRecord([updatedTask]);
    await emitTaskRealtimeEvent({
      type: "TASK_UPDATED",
      task: populated,
    });
    return res.status(200).json(populated);
  } catch (err) {
    console.error("Add task request error:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

export const markTasksAsSeen = async (req, res) => {
  try {
    const currentUserId = req.admin?.id || req.admin?._id;

    await supabase
      .from("tasks")
      .update({ is_new: false })
      .eq("assigned_to", currentUserId)
      .eq("is_new", true);

    res.status(200).json({ message: "Tasks marked as seen" });
  } catch (err) {
    console.error("Mark tasks as seen error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

export const markTaskNotificationsAsRead = async (req, res) => {
  try {
    const taskId = req.params.taskId || req.params.id;
    const currentUserId = req.admin?.id || req.admin?._id;
    const isSupreme = req.admin?.role === "Supreme";

    if (!currentUserId || !taskId) {
      return res.status(400).json({ message: "Invalid user or task ID" });
    }

    // 1. Mark in Notifications table
    await supabase
      .from("notifications")
      .update({ is_read: true, read: true, read_at: new Date().toISOString() })
      .eq("recipient_id", currentUserId)
      .eq("target_id", taskId);

    // 2. Mark in Task.requests array
    const { data: task } = await supabase.from("tasks").select("*").eq("id", taskId).single();

    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    if (!isTaskParticipant(task, currentUserId, req.admin?.role)) {
      return res.status(403).json({ message: "Forbidden: Not authorized for this task" });
    }

    if (Array.isArray(task.requests)) {
      let modified = false;
      const updatedRequests = task.requests.map((r) => {
        const reqUserId = typeof r.requestedBy === "object" ? r.requestedBy.id || r.requestedBy._id : r.requestedBy;
        if (String(reqUserId) !== String(currentUserId)) {
          modified = true;
          return {
            ...r,
            read: true,
            readBySupreme: isSupreme ? true : r.readBySupreme,
            readByNormal: !isSupreme ? true : r.readByNormal,
          };
        }
        return r;
      });

      if (modified) {
        await supabase.from("tasks").update({ requests: updatedRequests }).eq("id", taskId);
      }
    }

    const { data: refetched } = await supabase.from("tasks").select("*").eq("id", taskId).single();
    const populated = refetched ? (await formatTaskRecord([refetched]))[0] : null;

    return res.status(200).json({ success: true, taskId, task: populated });
  } catch (err) {
    console.error("Mark task notifications as read error:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

export const markRequestsAsRead = markTaskNotificationsAsRead;

export const getTaskCounts = async (req, res) => {
  try {
    const currentUserId = req.admin?.id || req.admin?._id;

    const { count: pendingCount } = await supabase
      .from("tasks")
      .select("*", { count: "exact", head: true })
      .eq("assigned_to", currentUserId)
      .eq("status", "Pending");

    const { count: inProgressCount } = await supabase
      .from("tasks")
      .select("*", { count: "exact", head: true })
      .eq("assigned_to", currentUserId)
      .eq("status", "In Progress");

    const { count: unseenCount } = await supabase
      .from("tasks")
      .select("*", { count: "exact", head: true })
      .eq("assigned_to", currentUserId)
      .eq("is_new", true);

    res.json({ pendingCount: pendingCount || 0, inProgressCount: inProgressCount || 0, unseenCount: unseenCount || 0 });
  } catch (err) {
    console.error("Get task counts error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

export const getSupremeNotifications = async (req, res) => {
  try {
    const currentUserId = req.admin?.id || req.admin?._id;

    if (req.admin?.role !== "Supreme") {
      return res.status(403).json({ message: "Not authorized" });
    }

    const { data: tasks } = await supabase.from("tasks").select("*");
    const formatted = await formatTaskRecord(tasks || []);

    const filtered = formatted
      .map((t) => {
        if (Array.isArray(t.requests)) {
          t.requests = t.requests.filter((r) => {
            const reqUserId = typeof r.requestedBy === "object" ? r.requestedBy.id || r.requestedBy._id : r.requestedBy;
            return !r.readBySupreme && String(reqUserId) !== String(currentUserId);
          });
        }
        return t;
      })
      .filter((t) => Array.isArray(t.requests) && t.requests.length > 0);

    res.json(filtered);
  } catch (err) {
    console.error("Get supreme notifications error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

export const markSupremeRequestsAsRead = async (req, res) => {
  try {
    if (req.admin?.role !== "Supreme") {
      return res.status(403).json({ message: "Not authorized" });
    }

    const { data: tasks } = await supabase.from("tasks").select("*");

    for (const t of tasks || []) {
      if (Array.isArray(t.requests)) {
        const updated = t.requests.map((r) => ({ ...r, readBySupreme: true, read: true }));
        await supabase.from("tasks").update({ requests: updated }).eq("id", t.id);
      }
    }

    res.status(200).json({ message: "All requests marked as read." });
  } catch (err) {
    console.error("Mark supreme requests as read error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

export const getNormalNotifications = async (req, res) => {
  try {
    const currentUserId = req.admin?.id || req.admin?._id;

    const { data: tasks } = await supabase
      .from("tasks")
      .select("*")
      .or(`assigned_to.eq.${currentUserId},assigned_by.eq.${currentUserId}`);

    const formatted = await formatTaskRecord(tasks || []);

    const filtered = formatted
      .map((t) => {
        if (Array.isArray(t.requests)) {
          t.requests = t.requests.filter((r) => {
            const reqUserId = typeof r.requestedBy === "object" ? r.requestedBy.id || r.requestedBy._id : r.requestedBy;
            return !r.readByNormal && String(reqUserId) !== String(currentUserId);
          });
        }
        return t;
      })
      .filter((t) => Array.isArray(t.requests) && t.requests.length > 0);

    res.json(filtered);
  } catch (err) {
    console.error("Get normal notifications error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

export const markNormalRequestsAsRead = async (req, res) => {
  try {
    const currentUserId = req.admin?.id || req.admin?._id;

    const { data: tasks } = await supabase
      .from("tasks")
      .select("*")
      .or(`assigned_to.eq.${currentUserId},assigned_by.eq.${currentUserId}`);

    for (const t of tasks || []) {
      if (Array.isArray(t.requests)) {
        const updated = t.requests.map((r) => ({ ...r, readByNormal: true, read: true }));
        await supabase.from("tasks").update({ requests: updated }).eq("id", t.id);
      }
    }

    res.status(200).json({ message: "All normal requests marked as read." });
  } catch (err) {
    console.error("Mark normal requests as read error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

export const markSingleRequestAsRead = async (req, res) => {
  try {
    const { requestId } = req.params;
    const currentUserId = req.admin?.id || req.admin?._id;
    const isSupreme = req.admin?.role === "Supreme";

    let query = supabase.from("tasks").select("*");
    if (!isSupreme) {
      query = query.or(`assigned_to.eq.${currentUserId},assigned_by.eq.${currentUserId}`);
    }
    const { data: tasks } = await query;

    for (const t of tasks || []) {
      if (Array.isArray(t.requests)) {
        let modified = false;
        const updated = t.requests.map((r) => {
          if (String(r._id || r.id) === String(requestId)) {
            modified = true;
            return {
              ...r,
              read: true,
              readBySupreme: isSupreme ? true : Boolean(r.readBySupreme),
              readByNormal: !isSupreme ? true : Boolean(r.readByNormal),
            };
          }
          return r;
        });

        if (modified) {
          await supabase.from("tasks").update({ requests: updated }).eq("id", t.id);
        }
      }
    }

    res.status(200).json({ message: "Request marked as read." });
  } catch (err) {
    console.error("Mark single request error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

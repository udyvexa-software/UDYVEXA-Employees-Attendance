import mongoose from "mongoose";
import { getTaskModel } from "../models/Task.js";
import { getNotificationModel } from "../models/Notification.js";
import { getAdminModels } from "../models/Admin.js";
import { getRoleModel } from "../models/Role.js";
import { createNotificationHelper } from "./notificationController.js";

// Helper function to safely populate Task documents without N+1 query overhead
const populateTaskDetails = async (tasks) => {
  if (!Array.isArray(tasks) || tasks.length === 0) return tasks;

  const { Admin, SupremeAdmin } = getAdminModels();

  const adminIdsToFetch = new Set();
  const supremeIdsToFetch = new Set();

  tasks.forEach((t) => {
    if (!t) return;
    if (t.assignedTo && mongoose.Types.ObjectId.isValid(t.assignedTo)) {
      adminIdsToFetch.add(t.assignedTo.toString());
    }
    if (t.assignedBy && mongoose.Types.ObjectId.isValid(t.assignedBy)) {
      adminIdsToFetch.add(t.assignedBy.toString());
      supremeIdsToFetch.add(t.assignedBy.toString());
    }
    if (Array.isArray(t.requests)) {
      t.requests.forEach((r) => {
        if (r && r.requestedBy && mongoose.Types.ObjectId.isValid(r.requestedBy)) {
          if (r.requestedByModel === "SupremeAdmin") {
            supremeIdsToFetch.add(r.requestedBy.toString());
          } else {
            adminIdsToFetch.add(r.requestedBy.toString());
            supremeIdsToFetch.add(r.requestedBy.toString());
          }
        }
      });
    }
  });

  const [adminsList, supremeList] = await Promise.all([
    adminIdsToFetch.size > 0
      ? Admin.find({ _id: { $in: Array.from(adminIdsToFetch) } })
          .select("name role _id")
          .lean()
          .catch(() => [])
      : [],
    supremeIdsToFetch.size > 0
      ? SupremeAdmin.find({ _id: { $in: Array.from(supremeIdsToFetch) } })
          .select("name role _id")
          .lean()
          .catch(() => [])
      : [],
  ]);

  const adminMap = new Map((adminsList || []).map((u) => [u._id.toString(), u]));
  const supremeMap = new Map((supremeList || []).map((u) => [u._id.toString(), u]));

  return tasks.map((t) => {
    if (!t) return t;
    const taskObj = typeof t.toObject === "function" ? t.toObject() : { ...t };

    // Populate assignedTo
    if (taskObj.assignedTo && mongoose.Types.ObjectId.isValid(taskObj.assignedTo)) {
      const idStr = taskObj.assignedTo.toString();
      taskObj.assignedTo = adminMap.get(idStr) || { _id: idStr, name: "Admin" };
    } else if (taskObj.assignedTo && typeof taskObj.assignedTo !== "object") {
      taskObj.assignedTo = { _id: taskObj.assignedTo, name: "Admin" };
    }

    // Populate assignedBy
    if (taskObj.assignedBy && mongoose.Types.ObjectId.isValid(taskObj.assignedBy)) {
      const idStr = taskObj.assignedBy.toString();
      taskObj.assignedBy =
        adminMap.get(idStr) || supremeMap.get(idStr) || { _id: idStr, name: "Supreme Admin" };
    } else if (taskObj.assignedBy && typeof taskObj.assignedBy !== "object") {
      taskObj.assignedBy = { _id: taskObj.assignedBy, name: "Supreme Admin" };
    }

    // Populate requests.requestedBy
    if (Array.isArray(taskObj.requests)) {
      taskObj.requests = taskObj.requests.map((r) => {
        if (!r) return r;
        if (r.requestedBy && mongoose.Types.ObjectId.isValid(r.requestedBy)) {
          const rIdStr = r.requestedBy.toString();
          const reqUser =
            r.requestedByModel === "SupremeAdmin"
              ? supremeMap.get(rIdStr) || adminMap.get(rIdStr)
              : adminMap.get(rIdStr) || supremeMap.get(rIdStr);

          return {
            ...r,
            requestedBy: reqUser || { _id: rIdStr, name: "User" },
          };
        } else if (r.requestedBy && typeof r.requestedBy !== "object") {
          return { ...r, requestedBy: { _id: r.requestedBy, name: "User" } };
        }
        return r;
      });
    }

    return taskObj;
  });
};

export const createTask = async (req, res) => {
  try {
    const Task = getTaskModel();
    const { Admin } = getAdminModels();
    const Role = getRoleModel();
    const { title, description, assignedTo, dueDate, priority } = req.body;
    const assignedBy = req.admin._id;

    if (req.admin.role !== "Supreme") {
      const currentUserRoleName = req.admin.role;
      const currentUserRole = await Role.findOne({ name: currentUserRoleName });
      
      if (!currentUserRole) {
        return res.status(403).json({ message: "Your role cannot assign tasks." });
      }

      const targetUser = await Admin.findById(assignedTo);
      if (!targetUser) {
        return res.status(404).json({ message: "Target user not found" });
      }

      const targetRole = await Role.findOne({ name: targetUser.role });
      if (!targetRole || String(targetRole.reportsTo) !== String(currentUserRole._id)) {
        return res.status(403).json({ message: "You can only assign tasks to your direct subordinates." });
      }
    }

    const task = new Task({
      title,
      description,
      assignedTo,
      assignedBy,
      dueDate,
      priority,
    });

    await task.save();

    const senderId = String(assignedBy);
    const receiverId = String(assignedTo);

    console.log("Sender:", senderId);
    console.log("Receiver:", receiverId);

    let notification = null;
    if (senderId !== receiverId) {
      notification = await createNotificationHelper({
        title: `New Task Assigned: ${title}`,
        message: `You have been assigned a new task: ${title}`,
        type: "task_assigned",
        sender: assignedBy,
        recipient: assignedTo,
        targetTab: "tasks",
        targetId: String(task._id),
      });
    }

    console.log("Notification Created:", notification?._id || "None");

    const rawTask = await Task.findById(task._id).lean();
    const [populatedTask] = await populateTaskDetails([rawTask]);

    res.status(201).json(populatedTask);
  } catch (err) {
    console.error("==================================");
    console.error("ERROR MESSAGE:", err.message);
    console.error("STACK:", err.stack);
    console.error("FULL ERROR:", err);
    console.error("==================================");

    return res.status(500).json({
      success: false,
      message: err.message,
      stack: err.stack,
    });
  }
};

export const getTasks = async (req, res) => {
  try {
    const Task = getTaskModel();

    let query = {};
    const { type } = req.query;

    if (req.admin.role === "Supreme") {
      query = { assignedBy: req.admin._id };
    } else {
      if (type === "assigned_by") {
        query = { assignedBy: req.admin._id };
      } else {
        query = { assignedTo: req.admin._id };
      }
    }

    const rawTasks = await Task.find(query).sort({ createdAt: -1 }).lean();
    const tasks = await populateTaskDetails(rawTasks);

    res.json(tasks);
  } catch (err) {
    console.error("==================================");
    console.error("ERROR MESSAGE:", err.message);
    console.error("STACK:", err.stack);
    console.error("FULL ERROR:", err);
    console.error("==================================");

    return res.status(500).json({
      success: false,
      message: err.message,
      stack: err.stack,
    });
  }
};

export const updateTaskStatus = async (req, res) => {
  try {
    const Task = getTaskModel();
    const { id } = req.params;
    const { status } = req.body;

    const task = await Task.findById(id).lean();

    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    const currentUserId = String(req.admin?._id || req.admin?.id);
    const assignedToId = String(task.assignedTo?._id || task.assignedTo || "");
    const assignedById = String(task.assignedBy?._id || task.assignedBy || "");
    const isSupreme = req.admin?.role === "Supreme" || req.admin?.constructor?.modelName === "SupremeAdmin";

    const canAccess = isSupreme || currentUserId === assignedToId || currentUserId === assignedById;

    if (!canAccess) {
      return res.status(403).json({ message: "Not authorized to update task status" });
    }

    await Task.findByIdAndUpdate(id, { $set: { status } });
    const updatedTask = await Task.findById(id).lean();
    const [populated] = await populateTaskDetails([updatedTask]);

    res.json(populated);
  } catch (err) {
    console.error("==================================");
    console.error("ERROR MESSAGE:", err.message);
    console.error("STACK:", err.stack);
    console.error("FULL ERROR:", err);
    console.error("==================================");

    return res.status(500).json({
      success: false,
      message: err.message,
      stack: err.stack,
    });
  }
};

export const deleteTask = async (req, res) => {
  try {
    const Task = getTaskModel();
    const { id } = req.params;

    if (req.admin.role !== "Supreme") {
      return res.status(403).json({ message: "Not authorized" });
    }

    const task = await Task.findById(id);

    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    await task.deleteOne();

    res.json({ message: "Task deleted successfully" });
  } catch (err) {
    console.error("==================================");
    console.error("ERROR MESSAGE:", err.message);
    console.error("STACK:", err.stack);
    console.error("FULL ERROR:", err);
    console.error("==================================");

    return res.status(500).json({
      success: false,
      message: err.message,
      stack: err.stack,
    });
  }
};

export const markTasksAsSeen = async (req, res) => {
  try {
    const Task = getTaskModel();
    const adminId = req.admin._id;

    await Task.updateMany(
      { assignedTo: adminId, isNew: true },
      { $set: { isNew: false } }
    );

    res.status(200).json({ message: "Tasks marked as seen" });
  } catch (err) {
    console.error("==================================");
    console.error("ERROR MESSAGE:", err.message);
    console.error("STACK:", err.stack);
    console.error("FULL ERROR:", err);
    console.error("==================================");

    return res.status(500).json({
      success: false,
      message: err.message,
      stack: err.stack,
    });
  }
};

export const addTaskRequest = async (req, res) => {
  try {
    const Task = getTaskModel();
    const { id } = req.params;
    const { message } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({ message: "Message text is required." });
    }

    const task = await Task.findById(id).lean();

    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    const currentUserId = String(req.admin?._id || req.admin?.id);
    const assignedToId = String(task.assignedTo?._id || task.assignedTo || "");
    const assignedById = String(task.assignedBy?._id || task.assignedBy || "");
    const isSupreme = req.admin?.role === "Supreme" || req.admin?.constructor?.modelName === "SupremeAdmin";

    const canAccess =
      isSupreme ||
      currentUserId === assignedToId ||
      currentUserId === assignedById;

    if (!canAccess) {
      return res.status(403).json({ message: "Not authorized to post in this discussion" });
    }

    const newRequest = {
      message: message.trim(),
      requestedBy: req.admin._id,
      requestedByModel: isSupreme ? "SupremeAdmin" : "Admin",
      read: false,
      readBySupreme: isSupreme,
      readByNormal: false,
      createdAt: new Date(),
    };

    await Task.findByIdAndUpdate(id, {
      $push: { requests: newRequest },
    });

    const receiverId = isSupreme ? assignedToId : assignedById;

    if (receiverId && receiverId !== "undefined" && receiverId !== "[object Object]" && currentUserId !== receiverId) {
      try {
        await createNotificationHelper({
          title: `Task Message: ${task.title}`,
          message: `${req.admin.name || "User"}: ${message.trim()}`,
          type: "task_request",
          sender: req.admin._id,
          recipient: receiverId,
          targetTab: "tasks",
          targetId: String(task._id),
        });
      } catch (notifErr) {
        console.error("Non-blocking notification error:", notifErr);
      }
    }

    const updatedRawTask = await Task.findById(task._id).lean();
    const [populatedTask] = await populateTaskDetails([updatedRawTask]);

    return res.status(200).json(populatedTask);
  } catch (err) {
    console.error("==================================");
    console.error("ERROR MESSAGE:", err.message);
    console.error("STACK:", err.stack);
    console.error("FULL ERROR:", err);
    console.error("==================================");

    return res.status(500).json({
      success: false,
      message: err.message,
      stack: err.stack,
    });
  }
};

export const markTaskNotificationsAsRead = async (req, res) => {
  try {
    const Task = getTaskModel();
    const Notification = getNotificationModel();

    const taskId = req.params.taskId || req.params.id;
    const currentUserId = req.admin?._id || req.admin?.id;
    if (!currentUserId) {
      return res.status(401).json({ message: "User not authenticated" });
    }

    const currentUserIdStr = String(currentUserId);
    const isSupreme =
      req.admin?.role === "Supreme" ||
      req.admin?.constructor?.modelName === "SupremeAdmin";

    if (!taskId) {
      return res.status(400).json({ message: "Task ID is required" });
    }

    const isObjectId = mongoose.Types.ObjectId.isValid(taskId);
    const taskObjId = isObjectId ? new mongoose.Types.ObjectId(taskId) : null;
    const userObjId = mongoose.Types.ObjectId.isValid(currentUserId)
      ? new mongoose.Types.ObjectId(currentUserId)
      : currentUserId;

    const userStrId = String(currentUserId);
    const taskStrId = String(taskId);

    let markedAsRead = 0;

    // 1. Update Notification collection for current user & task using $and to avoid JS object key collision
    const notifResult = await Notification.updateMany(
      {
        $and: [
          {
            $or: [
              { recipient: userObjId },
              { recipient: userStrId },
            ],
          },
          {
            $or: [
              { targetId: taskStrId },
              ...(taskObjId ? [{ targetId: taskObjId.toString() }] : []),
            ],
          },
          {
            $or: [
              { read: { $ne: true } },
              { isRead: { $ne: true } },
            ],
          },
        ],
      },
      {
        $set: {
          isRead: true,
          read: true,
          readAt: new Date(),
        },
      }
    );

    markedAsRead += notifResult.modifiedCount || 0;

    // 2. Update embedded Task.requests array for current user & task
    const task = await Task.findOne({
      $or: [
        { _id: taskId },
        ...(taskObjId ? [{ _id: taskObjId }] : []),
      ],
    });

    if (task && Array.isArray(task.requests)) {
      let requestsModified = false;
      task.requests.forEach((reqItem) => {
        const reqSenderId = String(reqItem.requestedBy?._id || reqItem.requestedBy || "");
        // Only mark as read if current user is the RECEIVER (do not mark sender's own requests)
        if (reqSenderId !== currentUserIdStr) {
          if (isSupreme) {
            if (!reqItem.readBySupreme) {
              reqItem.readBySupreme = true;
              requestsModified = true;
              markedAsRead++;
            }
          } else {
            if (!reqItem.readByNormal) {
              reqItem.readByNormal = true;
              requestsModified = true;
              markedAsRead++;
            }
          }
          reqItem.read = true;
        }
      });

      if (requestsModified) {
        await task.save();
      }
    }

    const unreadAfterNotif = await Notification.countDocuments({
      recipient: userObjId,
      $and: [{ read: { $ne: true } }, { isRead: { $ne: true } }],
    });

    console.log("------------------------------------------");
    console.log("Current user ID:", currentUserIdStr);
    console.log("Task ID:", taskId);
    console.log("Unread notifications before:", unreadBeforeNotif);
    console.log("Notifications updated:", markedAsRead);
    console.log("Unread notifications after:", unreadAfterNotif);
    console.log("------------------------------------------");

    const rawTask = task ? await Task.findById(task._id).lean() : null;
    const populatedTask = rawTask ? (await populateTaskDetails([rawTask]))[0] : null;

    return res.status(200).json({
      success: true,
      markedAsRead,
      task: populatedTask,
    });
  } catch (err) {
    console.error("Error marking task notifications as read:", err);
    return res.status(500).json({ message: "Server error", error: err.message });
  }
};

export const markRequestsAsRead = markTaskNotificationsAsRead;

export const getTaskCounts = async (req, res) => {
  try {
    const Task = getTaskModel();
    const adminId = req.admin._id;

    const pendingCount = await Task.countDocuments({
      assignedTo: adminId,
      status: "Pending",
    });
    const inProgressCount = await Task.countDocuments({
      assignedTo: adminId,
      status: "In Progress",
    });
    const unseenCount = await Task.countDocuments({
      assignedTo: adminId,
      isNew: true,
    });

    res.json({ pendingCount, inProgressCount, unseenCount });
  } catch (err) {
    console.error("==================================");
    console.error("ERROR MESSAGE:", err.message);
    console.error("STACK:", err.stack);
    console.error("FULL ERROR:", err);
    console.error("==================================");

    return res.status(500).json({
      success: false,
      message: err.message,
      stack: err.stack,
    });
  }
};

export const getSupremeNotifications = async (req, res) => {
  try {
    const Task = getTaskModel();
    const adminId = req.admin._id;

    if (req.admin.role !== "Supreme") {
      return res.status(403).json({ message: "Not authorized" });
    }

    const rawTasks = await Task.find({
      "requests.readBySupreme": { $ne: true },
    }).lean();

    const tasks = await populateTaskDetails(rawTasks);

    const filteredTasks = tasks.map((t) => {
      if (Array.isArray(t.requests)) {
        t.requests = t.requests.filter((r) => {
          const reqSenderId = String(r.requestedBy?._id || r.requestedBy || "");
          const currentUserId = String(adminId);
          return !r.readBySupreme && reqSenderId !== currentUserId;
        });
      }
      return t;
    }).filter((t) => Array.isArray(t.requests) && t.requests.length > 0);

    res.json(filteredTasks);
  } catch (err) {
    console.error("Error in getSupremeNotifications:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

export const markSupremeRequestsAsRead = async (req, res) => {
  try {
    const Task = getTaskModel();

    if (req.admin.role !== "Supreme") {
      return res.status(403).json({ message: "Not authorized" });
    }

    await Task.updateMany(
      {},
      {
        $set: {
          "requests.$[].readBySupreme": true,
          "requests.$[].read": true,
        },
      }
    );

    res.status(200).json({ message: "All requests marked as read." });
  } catch (err) {
    console.error("Error marking supreme requests as read:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

export const markSingleRequestAsRead = async (req, res) => {
  try {
    const Task = getTaskModel();
    const { requestId } = req.params;

    if (!requestId) {
      return res.status(400).json({ message: "Invalid request ID" });
    }

    const isObjectId = mongoose.Types.ObjectId.isValid(requestId);
    const targetObjId = isObjectId ? new mongoose.Types.ObjectId(requestId) : null;

    console.log("Request ID:", requestId);
    console.log("Is Valid ObjectId:", isObjectId);

    const result = await Task.updateMany(
      {
        $or: [
          { "requests._id": requestId },
          ...(targetObjId ? [{ "requests._id": targetObjId }] : []),
        ],
      },
      {
        $set: {
          "requests.$[elem].readBySupreme": true,
          "requests.$[elem].readByNormal": true,
          "requests.$[elem].read": true,
        },
      },
      {
        arrayFilters: [
          {
            $or: [
              { "elem._id": requestId },
              ...(targetObjId ? [{ "elem._id": targetObjId }] : []),
            ],
          },
        ],
      }
    );

    console.log("Matched:", result.matchedCount);
    console.log("Modified:", result.modifiedCount);

    if (result.matchedCount === 0) {
      console.warn("No task request matched for ID:", requestId);
      return res.status(404).json({ message: "Task request not found" });
    }

    res.status(200).json({
      success: true,
      message: "Request marked as read.",
      matchedCount: result.matchedCount,
      modifiedCount: result.modifiedCount,
    });
  } catch (err) {
    console.error("Error marking single request as read:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

export const getNormalNotifications = async (req, res) => {
  try {
    const Task = getTaskModel();
    const adminId = req.admin._id;

    const rawTasks = await Task.find({
      $or: [
        { assignedTo: adminId },
        { assignedTo: String(adminId) },
        { assignedBy: adminId },
        { assignedBy: String(adminId) }
      ],
      "requests.readByNormal": { $ne: true },
    }).lean();

    const tasks = await populateTaskDetails(rawTasks);

    const filteredTasks = tasks.map((t) => {
      if (Array.isArray(t.requests)) {
        t.requests = t.requests.filter((r) => {
          const reqSenderId = String(r.requestedBy?._id || r.requestedBy || "");
          const currentUserId = String(adminId);
          return !r.readByNormal && reqSenderId !== currentUserId;
        });
      }
      return t;
    }).filter((t) => Array.isArray(t.requests) && t.requests.length > 0);

    res.json(filteredTasks);
  } catch (err) {
    console.error("Error in getNormalNotifications:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

export const markNormalRequestsAsRead = async (req, res) => {
  try {
    const Task = getTaskModel();
    const adminId = req.admin._id;

    await Task.updateMany(
      {
        $or: [
          { assignedTo: adminId },
          { assignedTo: String(adminId) }
        ],
      },
      {
        $set: {
          "requests.$[].readByNormal": true,
          "requests.$[].read": true,
        },
      }
    );

    res.status(200).json({ message: "All normal requests marked as read." });
  } catch (err) {
    console.error("Error marking normal requests as read:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

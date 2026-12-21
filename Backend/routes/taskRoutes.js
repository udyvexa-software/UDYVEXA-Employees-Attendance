import express from "express";
import {
  createTask,
  getTasks,
  getTaskById,
  updateTask,
  updateTaskStatus,
  addTaskRequest,
  deleteTask,
  markTasksAsSeen,
  markRequestsAsRead,
  markTaskNotificationsAsRead,
  getTaskCounts,
  getSupremeNotifications,
  markSupremeRequestsAsRead,
  getNormalNotifications,
  markNormalRequestsAsRead,
  markSingleRequestAsRead,
} from "../controllers/taskController.js";
import { verifyAuth } from "../controllers/authController.js";

const router = express.Router();

router.use(verifyAuth);

router.post("/", createTask);
router.get("/", getTasks);
router.get("/counts", getTaskCounts);
router.get("/supreme-notifications", getSupremeNotifications);
router.get("/normal-notifications", getNormalNotifications);

router.post("/mark-seen", markTasksAsSeen);
router.post("/mark-supreme-requests-read", markSupremeRequestsAsRead);
router.patch("/mark-supreme-requests-read", markSupremeRequestsAsRead);
router.post("/mark-normal-requests-read", markNormalRequestsAsRead);
router.patch("/mark-normal-requests-read", markNormalRequestsAsRead);

router.post("/requests/:requestId/read", markSingleRequestAsRead);
router.patch("/requests/:requestId/read", markSingleRequestAsRead);

router.post("/:taskId/notifications/read", markTaskNotificationsAsRead);
router.put("/:taskId/notifications/read", markTaskNotificationsAsRead);
router.post("/:taskId/messages/read", markTaskNotificationsAsRead);
router.put("/:taskId/messages/read", markTaskNotificationsAsRead);
router.post("/:id/requests/mark-read", markTaskNotificationsAsRead);
router.put("/:id/requests/mark-read", markTaskNotificationsAsRead);

router.get("/:id", getTaskById);
router.put("/:id", updateTask);
router.patch("/:id", updateTask);
router.put("/:id/status", updateTaskStatus);
router.delete("/:id", deleteTask);
router.post("/:id/requests", addTaskRequest);

export default router;

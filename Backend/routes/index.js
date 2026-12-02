import express from "express";
import authRoutes from "./authRoutes.js";
import attendanceRoutes from "./attendanceRoutes.js";
import adminRoutes from "./adminRoutes.js";
import collaborationRoutes from "./collaborationRoutes.js";
import recruitmentRoutes from "./recruitmentRoutes.js";
import securityRoutes from "./securityRoutes.js";
import internalCronRoutes from "./internalCronRoutes.js";
import taskRoutes from "./taskRoutes.js";
import dailyTaskUpdateRoutes from "./dailyTaskUpdateRoutes.js";
import roleRoutes from "./roleRoutes.js";
import holidayRoutes from "./holidayRoutes.js";
import leaveRoutes from "./leaveRoutes.js";
import notificationRoutes from "./notificationRoutes.js";

const router = express.Router();

// Core Workforce & Attendance Operations
router.use("/auth", authRoutes);
router.use("/attendance", attendanceRoutes);
router.use("/internal", internalCronRoutes);
router.use("/tasks", taskRoutes);
router.use("/daily-updates", dailyTaskUpdateRoutes);
router.use("/roles", roleRoutes);
router.use("/holidays", holidayRoutes);
router.use("/leaves", leaveRoutes);
router.use("/notifications", notificationRoutes);

// Admin & User Control
router.use("/admin", adminRoutes);

// Corporate Operations & Alliances
router.use("/collaborations", collaborationRoutes);
router.use("/recruitments", recruitmentRoutes);
router.use("/security", securityRoutes);

export default router;

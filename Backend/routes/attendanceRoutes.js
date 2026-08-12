// routes/attendanceRoutes.js
import express from "express";
import {
  markAttendance,
  getMyAttendance,
  getReport,
  getAllAttendance,
  exportAttendanceData,
  exportFullMonth,
} from "../controllers/attendanceController.js";
import { verifyAuth } from "../controllers/authController.js";

const router = express.Router();

// endpoints
router.post("/mark", verifyAuth, markAttendance);
router.get("/me", verifyAuth, getMyAttendance);

// admin/supreme routes
router.get("/report", verifyAuth, getReport);
router.get("/all", verifyAuth, getAllAttendance);
router.get("/export", verifyAuth, exportAttendanceData);
router.get("/export-full", verifyAuth, exportFullMonth);

export default router;

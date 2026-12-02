import express from "express";
import {
  autotasktesting,
  runScheduledTasksCron,
} from "../controllers/cronAttendanceController.js";

const router = express.Router();

// Vercel Cron invokes endpoints via GET; keep POST for backward compatibility
router.get("/attendance/auto-tasktesting", autotasktesting);
router.post("/attendance/auto-tasktesting", autotasktesting);

router.get("/tasks/dispatch-scheduled", runScheduledTasksCron);
router.post("/tasks/dispatch-scheduled", runScheduledTasksCron);

export default router;

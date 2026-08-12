import express from "express";
import { autotasktesting } from "../controllers/cronAttendanceController.js";

const router = express.Router();

router.post("/attendance/auto-tasktesting", autotasktesting);

export default router;

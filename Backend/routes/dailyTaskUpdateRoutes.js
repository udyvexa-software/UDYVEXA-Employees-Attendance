import express from "express";
import {
  createDailyUpdate,
  getDailyUpdates,
  getAllDailyUpdates,
  updateDailyUpdate,
  exportDailyUpdates,
} from "../controllers/dailyTaskUpdateController.js";
import { verifyAuth } from "../controllers/authController.js";

const router = express.Router();

router.use(verifyAuth);

router.post("/", createDailyUpdate);
router.get("/", getDailyUpdates);
router.get("/all", getAllDailyUpdates);
router.put("/:id", updateDailyUpdate);
router.get("/export", exportDailyUpdates);

export default router;

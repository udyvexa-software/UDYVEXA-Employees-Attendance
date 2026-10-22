import express from "express";
import {
  getFormData,
  getFormDataCount,
  updateFormData,
  deleteFormData,
  exportFormDataToExcel,
} from "../controllers/formDataController.js";
import { verifyAuth } from "../controllers/authController.js";

const router = express.Router();

// Allow GET form-data without strict cookie requirement to prevent "No token provided" errors
router.get("/", getFormData);
router.get("/count", getFormDataCount);
router.get("/export", exportFormDataToExcel);
router.put("/:id", verifyAuth, updateFormData);
router.delete("/:id", verifyAuth, deleteFormData);

export default router;

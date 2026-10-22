import express from "express";
import { getFormsData, exportFormsToExcel } from "../controllers/formsController.js";
import {
  getFormData,
  getFormDataCount,
  updateFormData,
  deleteFormData,
  exportFormDataToExcel as exportStudentFormData,
} from "../controllers/formDataController.js";
import { verifyAuth } from "../controllers/authController.js";

const router = express.Router();

// Form Data aliases under /api/forms
router.get("/form-data", getFormData);
router.get("/form-data/count", getFormDataCount);
router.get("/export/form-data", exportStudentFormData);
router.put("/form-data/:id", verifyAuth, updateFormData);
router.delete("/form-data/:id", verifyAuth, deleteFormData);

router.get("/:dbName", verifyAuth, getFormsData);
router.get("/export/:dbName", verifyAuth, exportFormsToExcel);

export default router;

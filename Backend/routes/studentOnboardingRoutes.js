// routes/studentOnboardingRoutes.js
import express from "express";
import multer from "multer";
import {
  getStudents,
  createStudent,
  updateStudent,
  deleteStudent,
  downloadSampleTemplate,
  validateStudentSheet,
  bulkImportStudents,
} from "../controllers/studentOnboardingController.js";
import { verifyAuth } from "../controllers/authController.js";

const router = express.Router();

// Memory storage for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB max
  fileFilter: (req, file, cb) => {
    const allowedMimes = [
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "application/vnd.ms-excel",
      "text/csv",
      "application/csv",
      "text/plain",
    ];
    if (
      allowedMimes.includes(file.mimetype) ||
      file.originalname.endsWith(".xlsx") ||
      file.originalname.endsWith(".csv") ||
      file.originalname.endsWith(".xls")
    ) {
      cb(null, true);
    } else {
      cb(new Error("Invalid file type. Only Excel (.xlsx, .xls) and CSV (.csv) files are allowed."));
    }
  },
});

// 1. Download Sample Template (Excel)
router.get("/template", downloadSampleTemplate);

// 2. Parse and Validate Sheet (Preview before saving)
router.post("/validate-sheet", verifyAuth, upload.single("file"), validateStudentSheet);

// 3. Bulk Import validated students
router.post("/bulk-import", verifyAuth, bulkImportStudents);

// 4. Student Records CRUD
router.get("/", verifyAuth, getStudents);
router.post("/", verifyAuth, createStudent);
router.put("/:id", verifyAuth, updateStudent);
router.delete("/:id", verifyAuth, deleteStudent);

export default router;

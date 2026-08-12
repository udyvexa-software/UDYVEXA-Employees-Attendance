// routes/collaborationRoutes.js
import express from "express";
import {
  createCollaboration,
  getCollaborations,
  exportCollaborationsToExcel,
  deleteCollaborations,
} from "../controllers/collaborationController.js";
import { verifyAuth } from "../controllers/authController.js";

const router = express.Router();

// Public route to create a collaboration
router.post("/", createCollaboration);

// Protected route to get all collaborations
router.get("/", verifyAuth, getCollaborations);

// Protected route to export collaborations to Excel
router.get("/export", verifyAuth, exportCollaborationsToExcel);

// Protected route to delete a recruitment
router.delete("/:id", verifyAuth, deleteCollaborations);

export default router;

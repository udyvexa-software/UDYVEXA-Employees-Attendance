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

const canAccessCollaborations = (req, res, next) => {
  if (
    req.admin &&
    (req.admin.role === "Supreme" || req.admin.permissions?.collaborations === true)
  ) {
    return next();
  }
  return res.status(403).json({ message: "Forbidden: Collaborations access required" });
};

// Public route to create a collaboration
router.post("/", createCollaboration);

// Protected route to get all collaborations
router.get("/", verifyAuth, canAccessCollaborations, getCollaborations);

// Protected route to export collaborations to Excel
router.get("/export", verifyAuth, canAccessCollaborations, exportCollaborationsToExcel);

// Protected route to delete a collaboration
router.delete("/:id", verifyAuth, canAccessCollaborations, deleteCollaborations);

export default router;

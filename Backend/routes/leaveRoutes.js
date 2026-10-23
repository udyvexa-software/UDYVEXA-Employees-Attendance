// Backend/routes/leaveRoutes.js
import express from "express";
import {
  applyForLeave,
  getLeaveHistory,
  getAllLeaveRequests,
  updateLeaveStatus,
  uploadLeaveDocument,
  getLeaveDocumentUrl,
  streamLeaveDocument,
} from "../controllers/leaveController.js";
import { verifyAuth } from "../controllers/authController.js";
import { uploadLeaveDocMiddleware } from "../middleware/leaveUploadMiddleware.js";

const router = express.Router();

// Apply for leave (supports optional document file upload) & get current user leave history
router
  .route("/")
  .post(verifyAuth, uploadLeaveDocMiddleware, applyForLeave)
  .get(verifyAuth, getLeaveHistory);

// Get all leave requests (Supreme Admin or attendance manager)
router.route("/all").get(verifyAuth, getAllLeaveRequests);

// Update leave status (approve / reject)
router.route("/:id").put(verifyAuth, updateLeaveStatus);

// Upload / attach document to an existing leave request
router
  .route("/document/:id")
  .put(verifyAuth, uploadLeaveDocMiddleware, uploadLeaveDocument);
router
  .route("/:id/document")
  .post(verifyAuth, uploadLeaveDocMiddleware, uploadLeaveDocument)
  .put(verifyAuth, uploadLeaveDocMiddleware, uploadLeaveDocument);

// Get secure signed URL for viewing document
router.route("/:id/document-url").get(verifyAuth, getLeaveDocumentUrl);
router.route("/document-url/:id").get(verifyAuth, getLeaveDocumentUrl);

// Direct authenticated streaming endpoint
router.route("/:id/document").get(verifyAuth, streamLeaveDocument);
router.route("/document/:id").get(verifyAuth, streamLeaveDocument);

export default router;

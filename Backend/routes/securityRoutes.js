// /routes/securityRoutes.js
import express from "express";
import {
  addAdmin,
  getAllAdmins,
  updateAdminPermissions,
  deleteAdmin,
} from "../controllers/securityController.js";
import { verifyAuth } from "../controllers/authController.js";

const router = express.Router();

// ➕ Add new user/admin
router.post("/add", verifyAuth, addAdmin);

// 📋 View all users
router.get("/all", verifyAuth, getAllAdmins);

// ✏️ Update permissions
router.put("/:id/permissions", verifyAuth, updateAdminPermissions);

// ❌ Delete user
router.delete("/:id", verifyAuth, deleteAdmin);

export default router;

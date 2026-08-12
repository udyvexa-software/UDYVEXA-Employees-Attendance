// /routes/adminRoutes.js
import express from "express";
import {
  createAdmin,
  createSupremeAdmin,
  getAdmins,
  getSupremeAdmins,
  updateAdminPermissions,
  deleteAdmin,
  uploadProfilePicture,
  changePassword,
  getSubordinates,
  getAssigners
} from "../controllers/adminController.js";
import { verifyAuth } from "../controllers/authController.js";

const router = express.Router();

// 🟢 Create a new admin (Supreme only)
router.post("/", verifyAuth, createAdmin);

// 🟢 Create a new supreme admin (Supreme only)
router.post("/create-supreme", verifyAuth, createSupremeAdmin);

// 🟣 Get all admins
router.get("/all", verifyAuth, getAdmins);

// 🟣 Get all supreme admins
router.get("/supreme", verifyAuth, getSupremeAdmins);

// Get subordinates
router.get("/subordinates", verifyAuth, getSubordinates);

// Get assigners
router.get("/assigners", verifyAuth, getAssigners);

// 🖼️ Upload Profile Picture
router.post("/profile-picture", verifyAuth, uploadProfilePicture);

// 🔑 Change Password
router.post("/change-password", verifyAuth, changePassword);

// 🟠 Update permissions
router.put("/:id", verifyAuth, updateAdminPermissions);

router.delete("/:id", verifyAuth, deleteAdmin);

export default router;

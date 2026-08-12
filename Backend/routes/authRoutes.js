import express from "express";
import {
  createSupremeAdmin,
  login,
  logout,
  verifyAuth,
} from "../controllers/authController.js";

const router = express.Router();

// 🏗️ Create Supreme Admin (Postman only)
router.post("/create-supreme", createSupremeAdmin);

// 🟢 Login route (shared for both Supreme & Normal Admin)
router.post("/login", login);

// 🔒 Verify token
router.get("/verify", verifyAuth, (req, res) => {
  res.json({ message: "Token is valid", admin: req.admin });
});

// 🚪 Logout route
router.post("/logout", verifyAuth, logout);

export default router;

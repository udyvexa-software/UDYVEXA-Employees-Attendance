import express from "express";
import jwt from "jsonwebtoken";
import { getAdminModels } from "../models/Admin.js";
import {
  getAdminsNotInPayroll,
  addPayrollMember,
  getPayrollMembers,
  updatePayrollMember,
  createPayslip,
  getPayslips,
  getMyPayslips,
} from "../controllers/payrollController.js";

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET;

// Middleware to check for authentication
const isAuthenticated = async (req, res, next) => {
  try {
    const token = req.cookies.admin_token;
    if (!token) {
      return res.status(401).json({ message: "No token provided" });
    }
    const decoded = jwt.verify(token, JWT_SECRET);
    const { Admin, SupremeAdmin } = getAdminModels();
    let admin = null;
    if (decoded.role === "Supreme") {
      admin = await SupremeAdmin.findById(decoded.id).select("-passwordHash").lean();
      if (!admin) admin = await Admin.findById(decoded.id).select("-passwordHash").lean();
    } else {
      admin = await Admin.findById(decoded.id).select("-passwordHash").lean();
      if (!admin) admin = await SupremeAdmin.findById(decoded.id).select("-passwordHash").lean();
    }
    if (!admin) {
      return res.status(404).json({ message: "Admin not found" });
    }
    req.admin = admin;
    next();
  } catch (err) {
    return res.status(500).json({ message: "Authentication error" });
  }
};

// Middleware to check for Supreme Admin role or Payroll permission
const canAccessPayroll = (req, res, next) => {
  if (
    req.admin &&
    (req.admin.role === "Supreme" || req.admin.permissions?.payroll)
  ) {
    next();
  } else {
    res.status(403).json({ message: "Access denied. Insufficient permissions." });
  }
};

// Supreme-only routes for member and payslip management
router.get("/admins-not-in-payroll", isAuthenticated, canAccessPayroll, getAdminsNotInPayroll);
router.post("/members", isAuthenticated, canAccessPayroll, addPayrollMember);
router.get("/members", isAuthenticated, canAccessPayroll, getPayrollMembers);
router.put("/members/:id", isAuthenticated, canAccessPayroll, updatePayrollMember);
router.post("/payslips", isAuthenticated, canAccessPayroll, createPayslip);
router.get("/payslips", isAuthenticated, canAccessPayroll, getPayslips);

// Route for normal admins to get their own payslips
router.get("/payslips/my", isAuthenticated, getMyPayslips);

export default router;

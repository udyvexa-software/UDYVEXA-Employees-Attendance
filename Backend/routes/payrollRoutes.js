import express from "express";
import { verifyAuth } from "../controllers/authController.js";
import {
  getAdminsNotInPayroll,
  addPayrollMember,
  getPayrollMembers,
  updatePayrollMember,
  deletePayrollMember,
  createPayslip,
  getPayslips,
  updatePayslipPermission,
  getMyPayslips,
} from "../controllers/payrollController.js";

const router = express.Router();

// Middleware to check for Supreme Admin role
const canAccessPayroll = (req, res, next) => {
  if (req.admin && req.admin.role === "Supreme") {
    next();
  } else {
    res.status(403).json({ message: "Access denied. Supreme admin access required." });
  }
};

// Supreme-only routes for member and payslip management
router.get("/admins-not-in-payroll", verifyAuth, canAccessPayroll, getAdminsNotInPayroll);
router.post("/members", verifyAuth, canAccessPayroll, addPayrollMember);
router.get("/members", verifyAuth, canAccessPayroll, getPayrollMembers);
router.put("/members/:id", verifyAuth, canAccessPayroll, updatePayrollMember);
router.delete("/members/:id", verifyAuth, canAccessPayroll, deletePayrollMember);
router.post("/payslips", verifyAuth, canAccessPayroll, createPayslip);
router.get("/payslips", verifyAuth, canAccessPayroll, getPayslips);
router.patch(
  "/payslips/:memberId/:payslipId/permission",
  verifyAuth,
  canAccessPayroll,
  updatePayslipPermission
);

// Route for normal admins to get their own payslips
router.get("/payslips/my", verifyAuth, getMyPayslips);

export default router;

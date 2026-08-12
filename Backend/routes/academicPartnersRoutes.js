// Backend/routes/academicPartnersRoutes.js
import express from "express";
import jwt from "jsonwebtoken";
import { getAdminModels } from "../models/Admin.js";
import {
  getColleges,
  createCollege,
  updateCollege,
  deleteCollege,
  getInstitutes,
  createInstitute,
  updateInstitute,
  deleteInstitute,
} from "../controllers/academicPartnersController.js";

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET;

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

const canAccessAcademicPartners = (req, res, next) => {
  if (req.admin && (req.admin.role === "Supreme" || req.admin.permissions?.['academic-partners'])) {
    next();
  } else {
    res.status(403).json({ message: "Access denied. You do not have permission for Academic Partners." });
  }
};

// All routes in this file are protected
router.use(isAuthenticated, canAccessAcademicPartners);

router.get("/colleges", getColleges);
router.post("/colleges", createCollege);
router.put("/colleges/:id", updateCollege);
router.delete("/colleges/:id", deleteCollege);

router.get("/institutes", getInstitutes);
router.post("/institutes", createInstitute);
router.put("/institutes/:id", updateInstitute);
router.delete("/institutes/:id", deleteInstitute);

export default router;
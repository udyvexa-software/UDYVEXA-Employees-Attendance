// Backend/routes/academicPartnersRoutes.js
import express from "express";
import { verifyAuth } from "../controllers/authController.js";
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

const canAccessAcademicPartners = (req, res, next) => {
  if (
    req.admin &&
    (req.admin.role === "Supreme" ||
      req.admin.permissions?.['academic-partners'] ||
      req.admin.permissions?.academicPartners)
  ) {
    next();
  } else {
    res.status(403).json({ message: "Access denied. You do not have permission for Academic Partners." });
  }
};

// All routes in this file are protected
router.use(verifyAuth, canAccessAcademicPartners);

router.get("/colleges", getColleges);
router.post("/colleges", createCollege);
router.put("/colleges/:id", updateCollege);
router.delete("/colleges/:id", deleteCollege);

router.get("/institutes", getInstitutes);
router.post("/institutes", createInstitute);
router.put("/institutes/:id", updateInstitute);
router.delete("/institutes/:id", deleteInstitute);

export default router;
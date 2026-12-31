// routes/recruitmentRoutes.js
import express from 'express';
import {
  createRecruitment,
  getRecruitments,
  getRecruitmentById,
  updateRecruitment,
  deleteRecruitment,
  exportRecruitmentsToExcel,
  updateRecruitmentStatus,
} from '../controllers/recruitmentController.js';
import { verifyAuth } from '../controllers/authController.js';

const router = express.Router();

const canAccessRecruitments = (req, res, next) => {
  if (
    req.admin &&
    (req.admin.role === "Supreme" || req.admin.permissions?.recruitments === true)
  ) {
    return next();
  }
  return res.status(403).json({ message: "Forbidden: Recruitments access required" });
};

const canAccessRecruitmentsOrEmployees = (req, res, next) => {
  if (
    req.admin &&
    (req.admin.role === "Supreme" ||
      req.admin.permissions?.recruitments === true ||
      req.admin.permissions?.["placed-employees"] === true)
  ) {
    return next();
  }
  return res
    .status(403)
    .json({ message: "Forbidden: Recruitments or Employees access required" });
};

// Public route to create a recruitment
router.post('/', createRecruitment);

// Protected route to get all recruitments (scoped to Placed for Employees-only users)
router.get('/', verifyAuth, canAccessRecruitmentsOrEmployees, getRecruitments);

// Protected route to export recruitments to Excel (scoped to Placed for Employees-only users)
router.get('/export', verifyAuth, canAccessRecruitmentsOrEmployees, exportRecruitmentsToExcel);

// Protected route to get a single recruitment by ID (scoped to Placed for Employees-only users)
router.get('/:id', verifyAuth, canAccessRecruitmentsOrEmployees, getRecruitmentById);

// Protected route to update recruitment status (scoped to Placed for Employees-only users)
router.put('/:id/status', verifyAuth, canAccessRecruitmentsOrEmployees, updateRecruitmentStatus);

// Protected route to update recruitment details (scoped to Placed for Employees-only users)
router.put('/:id', verifyAuth, canAccessRecruitmentsOrEmployees, updateRecruitment);

// Protected route to delete a recruitment (Recruitments/Supreme only)
router.delete('/:id', verifyAuth, canAccessRecruitments, deleteRecruitment);

export default router;
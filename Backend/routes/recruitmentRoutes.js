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

// Public route to create a recruitment
router.post('/', createRecruitment);

// Protected route to get all recruitments
router.get('/', verifyAuth, canAccessRecruitments, getRecruitments);

// Protected route to export recruitments to Excel
router.get('/export', verifyAuth, canAccessRecruitments, exportRecruitmentsToExcel);

// Protected route to get a single recruitment by ID
router.get('/:id', verifyAuth, canAccessRecruitments, getRecruitmentById);

// Protected route to update recruitment status
router.put('/:id/status', verifyAuth, canAccessRecruitments, updateRecruitmentStatus);

// Protected route to update recruitment details
router.put('/:id', verifyAuth, canAccessRecruitments, updateRecruitment);

// Protected route to delete a recruitment
router.delete('/:id', verifyAuth, canAccessRecruitments, deleteRecruitment);

export default router;
// routes/recruitmentRoutes.js
import express from 'express';
import {
  createRecruitment,
  getRecruitments,
  getRecruitmentById,
  deleteRecruitment,
  exportRecruitmentsToExcel,
  updateRecruitmentStatus,
} from '../controllers/recruitmentController.js';
import { verifyAuth } from '../controllers/authController.js';

const router = express.Router();

// Public route to create a recruitment
router.post('/', createRecruitment);

// Protected route to get all recruitments
router.get('/', verifyAuth, getRecruitments);

// Protected route to export recruitments to Excel
router.get('/export', verifyAuth, exportRecruitmentsToExcel);

// Protected route to get a single recruitment by ID
router.get('/:id', verifyAuth, getRecruitmentById);

// Protected route to update recruitment status
router.put('/:id/status', verifyAuth, updateRecruitmentStatus);

// Protected route to delete a recruitment
router.delete('/:id', verifyAuth, deleteRecruitment);

export default router;
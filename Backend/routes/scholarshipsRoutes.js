// routes/scholarshipsRoutes.js
import express from 'express';
import { getScholarshipsData, exportScholarshipsToExcel } from '../controllers/scholarshipsController.js';
import { verifyAuth } from '../controllers/authController.js';

const router = express.Router();

router.get('/:dbName', verifyAuth, getScholarshipsData);
router.get("/export/:dbName", verifyAuth, exportScholarshipsToExcel);

export default router;

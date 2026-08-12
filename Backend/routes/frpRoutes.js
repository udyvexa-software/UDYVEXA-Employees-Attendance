import express from 'express';
import { createFRP, getFRPs, updateFRP, deleteFRP } from '../controllers/frpController.js';
import { verifyAuth } from '../controllers/authController.js';

const router = express.Router();

router.post('/', verifyAuth, createFRP);
router.get('/', verifyAuth, getFRPs);
router.put('/:id', verifyAuth, updateFRP);
router.delete('/:id', verifyAuth, deleteFRP);

export default router;
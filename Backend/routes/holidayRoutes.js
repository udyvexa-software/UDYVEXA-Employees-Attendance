import express from 'express';
const router = express.Router();
import { getHolidays, createHoliday, getHolidaysDesc, deleteHoliday } from '../controllers/holidayController.js';
import { verifyAuth } from '../controllers/authController.js';

router.route('/').get(verifyAuth, getHolidays).post(verifyAuth, createHoliday);
router.route('/desc').get(verifyAuth, getHolidaysDesc);
router.route('/:id').delete(verifyAuth, deleteHoliday);

export default router;

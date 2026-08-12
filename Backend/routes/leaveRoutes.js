import express from 'express';
const router = express.Router();
import { 
    applyForLeave, 
    getLeaveHistory, 
    getAllLeaveRequests, 
    updateLeaveStatus,
    uploadLeaveDocument
} from '../controllers/leaveController.js';
import { verifyAuth } from '../controllers/authController.js';

router.route('/').post(verifyAuth, applyForLeave).get(verifyAuth, getLeaveHistory);
router.route('/all').get(verifyAuth, getAllLeaveRequests);
router.route('/:id').put(verifyAuth, updateLeaveStatus);
router.route('/document/:id').put(verifyAuth, uploadLeaveDocument);

export default router;

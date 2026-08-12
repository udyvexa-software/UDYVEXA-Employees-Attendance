import express from 'express';
import { getNotifications, getUnreadCount, markAsRead, markAllAsRead } from '../controllers/notificationController.js';
import { verifyAuth } from '../controllers/authController.js';

const router = express.Router();

router.use(verifyAuth);

router.get('/', getNotifications);
router.get('/unread-count', getUnreadCount);
router.get('/count', getUnreadCount);

router.patch('/read-all', markAllAsRead);
router.put('/read-all', markAllAsRead);

router.patch('/:id/read', markAsRead);
router.put('/:id/read', markAsRead);

export default router;

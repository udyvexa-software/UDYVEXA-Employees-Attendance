import { getNotificationModel } from '../models/Notification.js';
import { getTaskModel } from '../models/Task.js';

/**
 * Internal helper to create notifications safely
 * Prevents self-notifications (sender === recipient) and duplicate spam
 */
export const createNotificationHelper = async ({
    title,
    message,
    type = 'general',
    sender = null,
    recipient,
    targetTab = 'attendance',
    targetId = null,
}) => {
    if (!recipient) return null;

    const senderId = sender ? String(sender) : null;
    const receiverId = String(recipient);

    // Issue 6: Prevent Self Notifications (sender == receiver)
    if (senderId && senderId === receiverId) {
        console.log("Self-notification blocked (sender == receiver)");
        return null;
    }

    const Notification = getNotificationModel();

    // Issue 5: Duplicate Notification Prevention (same sender, receiver, type, targetId in last 10s)
    const tenSecondsAgo = new Date(Date.now() - 10000);
    const existingDuplicate = await Notification.findOne({
        recipient,
        sender,
        type,
        targetId,
        createdAt: { $gte: tenSecondsAgo },
    });

    if (existingDuplicate) {
        console.log("Duplicate notification blocked within time window");
        return existingDuplicate;
    }

    const notification = new Notification({
        title,
        message,
        type,
        sender,
        recipient,
        targetTab,
        targetId,
        isRead: false,
        read: false,
        readAt: null,
    });

    await notification.save();
    console.log("Notification Created:", notification._id);
    return notification;
};

// @desc    Get notifications for the logged-in admin
// @route   GET /api/notifications
// @access  Private
export const getNotifications = async (req, res) => {
    try {
        const Notification = getNotificationModel();
        const showAll = req.query.all === "true";

        const query = { recipient: req.admin._id };
        if (!showAll) {
            query.isRead = false;
            query.read = { $ne: true };
        }

        const notifications = await Notification.find(query)
            .populate("sender", "name email profilePicture")
            .sort({ createdAt: -1 })
            .limit(50);

        const unreadCount = await Notification.countDocuments({
            recipient: req.admin._id,
            isRead: false,
            read: { $ne: true },
        });


        res.status(200).json(notifications);
    } catch (error) {
        console.error("Error fetching notifications:", error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// @desc    Get total unread notification count for the logged-in admin
// @route   GET /api/notifications/unread-count or /api/notifications/count
// @access  Private
export const getUnreadCount = async (req, res) => {
    try {
        const Notification = getNotificationModel();
        const Task = getTaskModel();
        const adminId = req.admin._id;
        const isSupreme = req.admin.role === "Supreme";

        // Count unread general notifications
        const generalUnread = await Notification.countDocuments({
            recipient: adminId,
            isRead: false,
            read: { $ne: true },
        });

        // Count unread task requests
        let taskUnread = 0;
        if (isSupreme) {
            const rawTasks = await Task.find({
                assignedBy: adminId,
                "requests.readBySupreme": false,
            }).lean();
            taskUnread = rawTasks.reduce((acc, t) => {
                const unreadReqs = Array.isArray(t.requests)
                    ? t.requests.filter((r) => !r.readBySupreme)
                    : [];
                return acc + unreadReqs.length;
            }, 0);
        } else {
            const rawTasks = await Task.find({
                assignedTo: adminId,
                "requests.readByNormal": false,
            }).lean();
            taskUnread = rawTasks.reduce((acc, t) => {
                const unreadReqs = Array.isArray(t.requests)
                    ? t.requests.filter((r) => !r.readByNormal)
                    : [];
                return acc + unreadReqs.length;
            }, 0);
        }

        const unreadCount = generalUnread + taskUnread;

  
        res.status(200).json({ unreadCount });
    } catch (error) {
        console.error("Error fetching notification count:", error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// @desc    Mark a single notification as read
// @route   PATCH /api/notifications/:id/read or PUT /api/notifications/:id/read
// @access  Private
export const markAsRead = async (req, res) => {
    try {
        const notificationId = req.params.id;
        const Notification = getNotificationModel();
        const notification = await Notification.findById(notificationId);

        if (!notification) {
            return res.status(404).json({ message: 'Notification not found' });
        }

        if (notification.recipient.toString() !== req.admin._id.toString()) {
            return res.status(403).json({ message: 'Forbidden: Unauthorized access to notification' });
        }

        notification.isRead = true;
        notification.read = true;
        notification.readAt = new Date();
        await notification.save();

        const unreadCount = await Notification.countDocuments({
            recipient: req.admin._id,
            isRead: false,
            read: { $ne: true },
        });


        res.status(200).json(notification);
    } catch (error) {
        console.error("Error marking notification as read:", error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// @desc    Mark all notifications for logged-in admin as read
// @route   PATCH /api/notifications/read-all or PUT /api/notifications/read-all
// @access  Private
export const markAllAsRead = async (req, res) => {
    try {
        const Notification = getNotificationModel();
        await Notification.updateMany(
            { recipient: req.admin._id },
            { $set: { isRead: true, read: true, readAt: new Date() } }
        );

        const unreadCount = 0;
      
        res.status(200).json({ message: "All notifications marked as read" });
    } catch (error) {
        console.error("Error marking all notifications as read:", error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

import mongoose from 'mongoose';

let Notification;

export function getNotificationModel() {
    if (Notification) return Notification;

    const conn =
        global.dbConnections?.adminCore ||
        mongoose.connections.find((c) => c.name === "AdminCore") ||
        mongoose;

    const notificationSchema = new mongoose.Schema({
        title: {
            type: String,
            required: true,
        },
        message: {
            type: String,
            required: true,
        },
        type: {
            type: String,
            required: true,
            default: 'general',
        },
        sender: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Admin',
            default: null,
        },
        recipient: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Admin',
            required: true,
        },
        targetTab: {
            type: String,
            default: 'attendance',
        },
        targetId: {
            type: String,
            default: null,
        },
        isRead: {
            type: Boolean,
            default: false,
        },
        read: {
            type: Boolean,
            default: false,
        },
        readAt: {
            type: Date,
            default: null,
        },
        createdAt: {
            type: Date,
            default: Date.now,
        },
    });

    notificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });
    notificationSchema.index({ recipient: 1, read: 1 });

    Notification = conn.models.Notification || conn.model('Notification', notificationSchema);

    return Notification;
}

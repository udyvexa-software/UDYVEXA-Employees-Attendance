// controllers/notificationController.js
import { supabase } from "../config/supabaseClient.js";
import { sendRealtimeUserEvent } from "../services/realtimeService.js";

const formatNotification = (n) => {
  if (!n) return null;
  const senderInfo = typeof n.sender === "object" ? n.sender : null;
  return {
    _id: n.id,
    id: n.id,
    title: n.title,
    message: n.message,
    type: n.type || "general",
    sender: senderInfo
      ? { _id: senderInfo.id, id: senderInfo.id, name: senderInfo.name, email: senderInfo.email, profilePicture: senderInfo.profile_picture || "" }
      : n.sender_id,
    recipient: n.recipient_id,
    targetTab: n.target_tab || n.targetTab || "attendance",
    targetId: n.target_id || n.targetId || "",
    isRead: n.is_read ?? n.isRead ?? false,
    read: n.read ?? false,
    readAt: n.read_at || n.readAt,
    createdAt: n.created_at || n.createdAt,
    updatedAt: n.updated_at || n.updatedAt,
  };
};

export const createNotificationHelper = async ({
  title,
  message,
  type = "general",
  sender = null,
  recipient,
  targetTab = "attendance",
  targetId = null,
}) => {
  if (!recipient) return null;

  const senderId = sender ? String(sender) : null;
  const receiverId = String(recipient);

  if (senderId && senderId === receiverId) {
    console.log("Self-notification blocked (sender == receiver)");
    return null;
  }

  const tenSecondsAgo = new Date(Date.now() - 10000).toISOString();
  const normalizedTargetId = targetId ? String(targetId) : "";
  const { data: existingDuplicate } = await supabase
    .from("notifications")
    .select("*")
    .eq("recipient_id", receiverId)
    .eq("type", type)
    .eq("target_id", normalizedTargetId)
    .gte("created_at", tenSecondsAgo)
    .maybeSingle();

  if (existingDuplicate) {
    console.log("Duplicate notification blocked within time window");
    return formatNotification(existingDuplicate);
  }

  const { data: notification, error } = await supabase
    .from("notifications")
    .insert([
      {
        title,
        message,
        type,
        sender_id: senderId,
        recipient_id: receiverId,
        target_tab: targetTab,
        target_id: targetId ? String(targetId) : "",
        is_read: false,
        read: false,
      },
    ])
    .select("*, sender:admins!notifications_sender_id_fkey(id, name, email, profile_picture)")
    .single();

  if (error) {
    console.error("Error creating notification:", error);
    return null;
  }

  const formatted = formatNotification(notification);
  try {
    await sendRealtimeUserEvent(receiverId, "NOTIFICATION_EVENT", {
      notification: formatted,
    });
    await sendRealtimeUserEvent(receiverId, "TASK_EVENT", {
      type: "NOTIFICATION_CREATED",
      notification: formatted,
    });
  } catch (rtErr) {
    console.error("[NOTIFICATION] Realtime broadcast failed:", rtErr);
  }

  console.log("Notification Created & Broadcasted:", notification.id, "to", receiverId);
  return formatted;
};

export const getNotifications = async (req, res) => {
  try {
    const currentUserId = req.admin?.id || req.admin?._id;
    const showAll = req.query.all === "true";

    let query = supabase
      .from("notifications")
      .select("*, sender:admins!notifications_sender_id_fkey(id, name, email, profile_picture)")
      .eq("recipient_id", currentUserId);

    if (!showAll) {
      query = query.eq("is_read", false);
    }

    const { data: notifications, error } = await query
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) throw error;

    res.status(200).json((notifications || []).map(formatNotification));
  } catch (error) {
    console.error("Error fetching notifications:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

export const getUnreadCount = async (req, res) => {
  try {
    const currentUserId = req.admin?.id || req.admin?._id;

    const { count: generalUnread } = await supabase
      .from("notifications")
      .select("*", { count: "exact", head: true })
      .eq("recipient_id", currentUserId)
      .eq("is_read", false);

    res.status(200).json({ unreadCount: generalUnread || 0 });
  } catch (error) {
    console.error("Error fetching notification count:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

export const markAsRead = async (req, res) => {
  try {
    const notificationId = req.params.id;
    const currentUserId = req.admin?.id || req.admin?._id;

    const { data: notification, error: fetchErr } = await supabase
      .from("notifications")
      .select("*")
      .eq("id", notificationId)
      .single();

    if (fetchErr || !notification) {
      return res.status(404).json({ message: "Notification not found" });
    }

    if (String(notification.recipient_id) !== String(currentUserId)) {
      return res.status(403).json({ message: "Forbidden: Unauthorized access to notification" });
    }

    const { data: updated, error: updateErr } = await supabase
      .from("notifications")
      .update({
        is_read: true,
        read: true,
        read_at: new Date().toISOString(),
      })
      .eq("id", notificationId)
      .select("*, sender:admins!notifications_sender_id_fkey(id, name, email, profile_picture)")
      .single();

    if (updateErr) throw updateErr;

    res.status(200).json(formatNotification(updated));
  } catch (error) {
    console.error("Error marking notification as read:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

export const markAllAsRead = async (req, res) => {
  try {
    const currentUserId = req.admin?.id || req.admin?._id;

    await supabase
      .from("notifications")
      .update({
        is_read: true,
        read: true,
        read_at: new Date().toISOString(),
      })
      .eq("recipient_id", currentUserId)
      .eq("is_read", false);

    res.status(200).json({ message: "All notifications marked as read" });
  } catch (error) {
    console.error("Error marking all notifications as read:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

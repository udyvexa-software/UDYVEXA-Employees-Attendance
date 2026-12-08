import { supabase } from "../config/supabaseClient.js";

const userChannels = new Map();

const broadcastToChannel = async (channelName, eventName, payload) => {
  try {
    let channel = userChannels.get(channelName);

    if (!channel) {
      channel = supabase.channel(channelName, {
        config: { broadcast: { self: true } },
      });
      userChannels.set(channelName, channel);

      await new Promise((resolve) => {
        let finished = false;
        channel.subscribe(async (status) => {
          if (status === "SUBSCRIBED" && !finished) {
            finished = true;
            try {
              await channel.send({
                type: "broadcast",
                event: eventName,
                payload,
              });
            } catch (e) {
              console.error(`[REALTIME] Send error on ${channelName}:`, e);
            }
            resolve();
          } else if ((status === "CHANNEL_ERROR" || status === "TIMED_OUT") && !finished) {
            finished = true;
            resolve();
          }
        });

        // Guard against indefinite hang if subscription is slow
        setTimeout(() => {
          if (!finished) {
            finished = true;
            resolve();
          }
        }, 1500);
      });
    } else {
      await channel.send({
        type: "broadcast",
        event: eventName,
        payload,
      });
    }
  } catch (err) {
    console.error(`[REALTIME] Failed to send realtime event to channel ${channelName}:`, err);
  }
};

/**
 * Broadcasts a real-time event to a specific user's private channel.
 * @param {string} userId - The target admin or employee ID.
 * @param {string} eventName - The event identifier (e.g., 'TASK_EVENT', 'NOTIFICATION_EVENT').
 * @param {object} payload - The event payload data.
 */
export const sendRealtimeUserEvent = async (userId, eventName, payload) => {
  if (!userId) return;

  const idStr = String(userId).trim();
  const channelNames = [
    `user-realtime:${idStr}`,
    `topbar-user-realtime:${idStr}`,
    `tasks-section-user-realtime:${idStr}`,
  ];

  if (idStr === "supreme_admins") {
    channelNames.push("tasks-section-supreme");
    channelNames.push("topbar-tasks-section-supreme");
  }

  for (const channelName of channelNames) {
    await broadcastToChannel(channelName, eventName, payload);
  }
};

/**
 * Broadcasts real-time Security & Roles events (ROLE_EVENT / ADMIN_EVENT)
 * to active Security & Roles subscribers.
 */
export const emitSecurityRealtimeEvent = async ({ eventName, type, record = null, id = null }) => {
  const payload = {
    type,
    record,
    id: id || record?.id || record?._id || null,
    timestamp: new Date().toISOString(),
  };

  await broadcastToChannel("security-realtime", eventName, payload);
};

/**
 * Helper to emit task created, updated, or delivered events to assigner, assignee, and supreme admins.
 */
export const emitTaskRealtimeEvent = async ({ type, task, notification = null }) => {
  if (!task || (!task.id && !task._id)) return;

  const payload = {
    type, // 'TASK_CREATED' | 'TASK_UPDATED' | 'TASK_DELIVERED' | 'TASK_DELETED'
    task,
    notification,
    timestamp: new Date().toISOString(),
  };

  const assignedToId = task.assignedTo?._id || task.assignedTo?.id || task.assigned_to;
  const assignedById = task.assignedBy?._id || task.assignedBy?.id || task.assigned_by;

  console.log(`[TASK] Realtime event triggered: type=${type}, taskId=${task.id || task._id}, assignedTo=${assignedToId}, assignedBy=${assignedById}`);

  // 1. Notify Assignee (Employee) if task is NOT scheduled (or if it was just delivered/sent)
  if (assignedToId && (task.status !== "SCHEDULED" || type === "TASK_DELIVERED")) {
    await sendRealtimeUserEvent(assignedToId, "TASK_EVENT", payload);
  }

  // 2. Notify Assigner (Admin/Manager) if different from Assignee
  if (assignedById && String(assignedById) !== String(assignedToId)) {
    await sendRealtimeUserEvent(assignedById, "TASK_EVENT", payload);
  }

  // 3. Always broadcast to supreme admin topic if supreme admin needs global real-time monitoring
  await sendRealtimeUserEvent("supreme_admins", "TASK_EVENT", payload);
};

/**
 * Broadcasts real-time leave lifecycle events (LEAVE_CREATED | LEAVE_UPDATED)
 * to the applicant and Supreme Admin subscribers.
 */
export const emitLeaveRealtimeEvent = async ({ type, leave }) => {
  if (!leave || (!leave.id && !leave._id)) return;

  const userId = leave.userId || leave.user_id || leave.user?.id || leave.user?._id;
  const payload = {
    type,
    leave,
    userId: userId ? String(userId).trim() : null,
    timestamp: new Date().toISOString(),
  };

  if (userId) {
    await broadcastToChannel(`leave-realtime:${String(userId).trim()}`, "LEAVE_EVENT", payload);
  }
  await broadcastToChannel("leave-realtime-supreme", "LEAVE_EVENT", payload);
};

/**
 * Broadcasts real-time Recruitment pipeline events (RECRUITMENT_CREATED | RECRUITMENT_UPDATED | RECRUITMENT_DELETED)
 * to active Recruitments subscribers. Strips large base64 resume payloads from broadcast messages.
 */
export const emitRecruitmentRealtimeEvent = async ({ type, record = null, id = null }) => {
  let lightRecord = record;
  if (record && typeof record === "object") {
    const { resumeData: _ignored, ...rest } = record;
    lightRecord = rest;
  }

  const payload = {
    type,
    record: lightRecord,
    id: id || record?.id || record?._id || null,
    timestamp: new Date().toISOString(),
  };

  await broadcastToChannel("recruitments-realtime", "RECRUITMENT_EVENT", payload);
};

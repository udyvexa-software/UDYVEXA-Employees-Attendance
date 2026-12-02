import { supabase } from "../config/supabaseClient.js";
import { createNotificationHelper } from "../controllers/notificationController.js";
import { formatTaskRecord } from "../controllers/taskController.js";
import { emitTaskRealtimeEvent } from "./realtimeService.js";

let isSchedulerRunning = false;

/**
 * Checks for tasks with status 'SCHEDULED' whose scheduledAt time has passed,
 * updates their status to 'Pending', and dispatches in-app notifications.
 */
export const checkAndDispatchScheduledTasks = async () => {
  if (isSchedulerRunning) {
    return { checked: 0, dispatched: 0, skipped: true };
  }

  isSchedulerRunning = true;
  let checkedCount = 0;
  let dispatchedCount = 0;

  try {
    const { data: scheduledTasks, error } = await supabase
      .from("tasks")
      .select("*")
      .eq("status", "SCHEDULED");

    if (error) {
      console.error("[TaskScheduler] Error fetching scheduled tasks:", error.message);
      return { checked: 0, dispatched: 0, error: error.message };
    }

    if (!scheduledTasks || scheduledTasks.length === 0) {
      return { checked: 0, dispatched: 0 };
    }

    checkedCount = scheduledTasks.length;
    const now = new Date();

    for (const task of scheduledTasks) {
      let metadata = {};
      try {
        metadata = typeof task.description === "string" ? JSON.parse(task.description) : task.description || {};
      } catch {
        metadata = { text: task.description || "" };
      }

      const scheduledAtStr = metadata.scheduledAt;
      if (!scheduledAtStr) continue;

      const scheduledAt = new Date(scheduledAtStr);
      if (isNaN(scheduledAt.getTime())) continue;

      if (scheduledAt <= now) {
        const sentAt = now.toISOString();
        const updatedDescription = JSON.stringify({
          ...metadata,
          deliveryType: "scheduled",
          scheduledAt: metadata.scheduledAt,
          sentAt: sentAt,
        });

        // Atomically update task status from SCHEDULED to Pending to prevent duplicate dispatches
        const { data: updatedList, error: updateErr } = await supabase
          .from("tasks")
          .update({
            status: "Pending",
            is_new: true,
            description: updatedDescription,
            updated_at: sentAt,
          })
          .eq("id", task.id)
          .eq("status", "SCHEDULED")
          .select();

        if (updateErr) {
          console.error(`[TaskScheduler] Error updating task ${task.id}:`, updateErr.message);
          continue;
        }

        const updated = Array.isArray(updatedList) && updatedList.length > 0 ? updatedList[0] : null;

        if (updated) {
          dispatchedCount++;
          console.log(`[TASK] Scheduler claimed task ID ${updated.id}`);
          let notifObj = null;
          if (String(updated.assigned_by) !== String(updated.assigned_to)) {
            try {
              notifObj = await createNotificationHelper({
                title: `New Task Assigned: ${updated.title}`,
                message: `You have been assigned a scheduled task: ${updated.title}`,
                type: "task_assigned",
                sender: updated.assigned_by,
                recipient: updated.assigned_to,
                targetTab: "tasks",
                targetId: updated.id,
              });
              console.log(`[TASK] Dispatched scheduled task notification for task ID ${updated.id}`);
            } catch (notifErr) {
              console.error(`[TASK] Notification error for task ID ${updated.id}:`, notifErr);
            }
          }

          // Format task & emit real-time event to employee and admin
          const [formattedTask] = await formatTaskRecord([updated]);
          await emitTaskRealtimeEvent({
            type: "TASK_DELIVERED",
            task: formattedTask,
            notification: notifObj,
          });
          console.log(`[TASK] Task delivered and realtime event sent for task ID ${updated.id}`);
        }
      }
    }

    return { checked: checkedCount, dispatched: dispatchedCount };
  } catch (err) {
    console.error("[TaskScheduler] Unexpected error in task scheduler check:", err);
    return { checked: checkedCount, dispatched: dispatchedCount, error: err.message };
  } finally {
    isSchedulerRunning = false;
  }
};

let schedulerInterval = null;

export const initTaskScheduler = () => {
  console.log("⏰ Task Scheduler initialized. Checking for scheduled tasks every 30 seconds.");
  // Run an immediate check on startup
  checkAndDispatchScheduledTasks();

  // Clear existing interval if re-initialized
  if (schedulerInterval) clearInterval(schedulerInterval);

  // Run every 30 seconds
  schedulerInterval = setInterval(checkAndDispatchScheduledTasks, 30000);
};

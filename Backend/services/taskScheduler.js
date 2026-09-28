import { supabase } from "../config/supabaseClient.js";
import { createNotificationHelper } from "../controllers/notificationController.js";

/**
 * Checks for tasks with status 'SCHEDULED' whose scheduledAt time has passed,
 * updates their status to 'Pending', and dispatches in-app notifications.
 */
export const checkAndDispatchScheduledTasks = async () => {
  try {
    const { data: scheduledTasks, error } = await supabase
      .from("tasks")
      .select("*")
      .eq("status", "SCHEDULED");

    if (error) {
      console.error("[TaskScheduler] Error fetching scheduled tasks:", error.message);
      return;
    }

    if (!scheduledTasks || scheduledTasks.length === 0) {
      return;
    }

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
        const { data: updated, error: updateErr } = await supabase
          .from("tasks")
          .update({
            status: "Pending",
            is_new: true,
            description: updatedDescription,
            updated_at: sentAt,
          })
          .eq("id", task.id)
          .eq("status", "SCHEDULED")
          .select()
          .single();

        if (updateErr) {
          console.error(`[TaskScheduler] Error updating task ${task.id}:`, updateErr.message);
          continue;
        }

        if (updated && String(updated.assigned_by) !== String(updated.assigned_to)) {
          try {
            await createNotificationHelper({
              title: `New Task Assigned: ${updated.title}`,
              message: `You have been assigned a scheduled task: ${updated.title}`,
              type: "task_assigned",
              sender: updated.assigned_by,
              recipient: updated.assigned_to,
              targetTab: "tasks",
              targetId: updated.id,
            });
            console.log(`[TaskScheduler] Dispatched scheduled task notification for task ID ${updated.id}`);
          } catch (notifErr) {
            console.error(`[TaskScheduler] Notification error for task ID ${updated.id}:`, notifErr);
          }
        }
      }
    }
  } catch (err) {
    console.error("[TaskScheduler] Unexpected error in task scheduler check:", err);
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

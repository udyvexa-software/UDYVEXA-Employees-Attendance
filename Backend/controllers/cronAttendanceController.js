import crypto from "crypto";
import { supabase } from "../config/supabaseClient.js";
import { checkAndDispatchScheduledTasks } from "../services/taskScheduler.js";

/**
 * Verifies cron invocation using CRON_SECRET via Vercel's Authorization Bearer header
 * or legacy x-cron-secret header using constant-time comparison.
 */
const verifyCronSecret = (req, res) => {
  const configuredSecret = process.env.CRON_SECRET;
  if (!configuredSecret) {
    res.status(503).json({ message: "Cron secret not configured" });
    return false;
  }

  const authHeader = req.get("authorization") || "";
  const bearerToken = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";
  const providedSecret = String(
    bearerToken || req.headers["x-cron-secret"] || ""
  );

  const expectedBuf = Buffer.from(configuredSecret);
  const providedBuf = Buffer.from(providedSecret);
  if (
    expectedBuf.length !== providedBuf.length ||
    !crypto.timingSafeEqual(expectedBuf, providedBuf)
  ) {
    res.status(403).json({ message: "Forbidden" });
    return false;
  }

  return true;
};

const getISTDateKey = (date = new Date()) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);

export const autotasktesting = async (req, res) => {
  try {
    if (!verifyCronSecret(req, res)) return;

    const now = new Date();
    const todayIst = getISTDateKey(now);

    const { data: eligibleAdmins } = await supabase
      .from("admins")
      .select("id")
      .neq("role", "Supreme");

    const adminIds = (eligibleAdmins || []).map((a) => a.id);

    if (!adminIds.length) {
      return res.json({ message: "No eligible admins" });
    }

    const { data: records } = await supabase
      .from("attendances")
      .select("*")
      .eq("date", todayIst)
      .in("admin_id", adminIds);

    let updatedCount = 0;

    for (const record of records || []) {
      const logs = Array.isArray(record.logs) ? [...record.logs] : [];
      if (logs.some((l) => l.type === "IN") && !logs.some((l) => l.type === "OUT")) {
        logs.push({
          type: "OUT",
          timestamp: now.toISOString(),
          reason: "Auto Clock-Out",
        });

        await supabase
          .from("attendances")
          .update({ logs, updated_at: now.toISOString() })
          .eq("id", record.id);

        updatedCount++;
      }
    }

    return res.json({
      message: "Auto task testing executed",
      processed: updatedCount,
    });
  } catch (err) {
    console.error("Auto task testing cron error:", err);
    return res.status(500).json({ message: "Cron execution failed" });
  }
};

export const runScheduledTasksCron = async (req, res) => {
  try {
    if (!verifyCronSecret(req, res)) return;

    const result = await checkAndDispatchScheduledTasks();
    if (result?.error) {
      return res.status(500).json({
        message: "Scheduled tasks dispatch failed",
        ...result,
      });
    }

    return res.status(200).json({
      message: "Scheduled tasks check executed",
      ...result,
    });
  } catch (err) {
    console.error("Scheduled tasks cron error:", err);
    return res.status(500).json({ message: "Scheduled tasks cron execution failed" });
  }
};

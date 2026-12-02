import crypto from "crypto";
import { supabase } from "../config/supabaseClient.js";

const getISTDateKey = (date = new Date()) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);

export const autotasktesting = async (req, res) => {
  try {
    const configuredSecret = process.env.CRON_SECRET;
    if (!configuredSecret) {
      return res.status(503).json({ message: "Cron secret not configured" });
    }

    const providedSecret = String(req.headers["x-cron-secret"] || "");
    const expectedBuf = Buffer.from(configuredSecret);
    const providedBuf = Buffer.from(providedSecret);
    if (
      expectedBuf.length !== providedBuf.length ||
      !crypto.timingSafeEqual(expectedBuf, providedBuf)
    ) {
      return res.status(403).json({ message: "Forbidden" });
    }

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

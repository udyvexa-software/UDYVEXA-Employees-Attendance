import { supabase } from "../config/supabaseClient.js";

export const autotasktesting = async (req, res) => {
  try {
    const secret = req.headers["x-cron-secret"] || process.env.CRON_SECRET;
    if (secret !== process.env.CRON_SECRET) {
      return res.status(403).json({ message: "Forbidden" });
    }

    const now = new Date();

    const { data: eligibleAdmins } = await supabase
      .from("admins")
      .select("id")
      .eq("role", "Admin");

    const adminIds = (eligibleAdmins || []).map((a) => a.id);

    if (!adminIds.length) {
      return res.json({ message: "No eligible admins" });
    }

    const { data: records } = await supabase
      .from("attendances")
      .select("*")
      .in("admin_id", adminIds);

    let updatedCount = 0;

    for (const record of records || []) {
      const logs = Array.isArray(record.logs) ? [...record.logs] : [];
      if (!logs.some((l) => l.type === "OUT")) {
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

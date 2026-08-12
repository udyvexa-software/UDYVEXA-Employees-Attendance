import getAttendanceModel from "../models/Attendance.js";
import { getAdminModels } from "../models/Admin.js";

export const autotasktesting = async (req, res) => {
  try {
    const secret = req.headers["x-cron-secret"] || process.env.CRON_SECRET;
    if (secret !== process.env.CRON_SECRET) {
      return res.status(403).json({ message: "Forbidden" });
    }

    const Attendance = getAttendanceModel();
    const { Admin } = getAdminModels();

    const now = new Date();

    // Find eligible admins
    const eligibleAdmins = await Admin.find({
      role: "Admin",
      tasktesting: true,
    }).select("_id");

    const adminIds = eligibleAdmins.map((a) => a._id);

    if (!adminIds.length) {
      return res.json({ message: "No eligible admins" });
    }

    const records = await Attendance.find({
      adminId: { $in: adminIds },
      plannedAutoClockOutAt: { $lte: now },
      autoClockOutCancelled: false,
      logs: { $not: { $elemMatch: { type: "OUT" } } },
    });

    let updatedCount = 0;

    for (const record of records) {
      record.logs.push({
        type: "OUT",
        timestamp: record.plannedAutoClockOutAt,
        reason: "",
      });

      record.plannedAutoClockOutAt = null;
      record.autoClockOutCancelled = true;

      await record.save();
      updatedCount++;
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

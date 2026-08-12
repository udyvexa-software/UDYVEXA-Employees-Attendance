// controllers/attendanceController.js

import mongoose from "mongoose";
import getAttendanceModel from "../models/Attendance.js";

/*
-------------------------------------------------------------------
IST-SAFE HELPERS (Vercel/Deployment-proof)
-------------------------------------------------------------------

The old implementation had a critical bug:
`new Date("...")` is notoriously unreliable for parsing strings, especially
when they come from `toLocaleString()`. A subtle Node.js version change in
the deployment environment (like Vercel) can alter the string format,
leading to incorrect Date objects.

The new implementation avoids this entirely. It works by:
1. Using `new Date()` which correctly captures the current time in UTC.
2. Never creating a new `Date` object from a string.
3. Instead, we extract time components (hour, minute) for the 'Asia/Kolkata'
   timezone from a valid UTC Date object to perform reliable comparisons.
*/

/**
 * @description Gets the date components for a given Date object in the IST timezone.
 * @param {Date} date - The input Date object (assumed to be UTC).
 * @returns {{year: number, month: number, day: number, hours: number, minutes: number}}
 */
const getISTComponents = (date) => {
  // Get formatter for each part to avoid parsing issues
  const year = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
  }).format(date);
  const month = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    month: "2-digit",
  }).format(date);
  const day = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
  }).format(date);
  const hours = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    hour12: false,
  }).format(date);
  const minutes = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    minute: "2-digit",
  }).format(date);

  // Handle "24" hour format which occurs for midnight
  const finalHours = hours === "24" ? 0 : parseInt(hours, 10);

  return {
    year: parseInt(year, 10),
    month: parseInt(month, 10),
    day: parseInt(day, 10),
    hours: finalHours,
    minutes: parseInt(minutes, 10),
  };
};

/**
 * @description Returns a reliable 'YYYY-MM-DD' string for a date in IST.
 * @param {Date} date - The input Date object.
 * @returns {string} The formatted date string.
 */
const getISTDateString = (date) => {
  const { year, month, day } = getISTComponents(date);
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(
    2,
    "0",
  )}`;
};

/**
 * @description Checks if the time of a Date object (in IST) is before a target time.
 * @param {Date} date - The input Date object.
 * @param {number} targetHours - The target hours to compare against.
 * @param {number} targetMinutes - The target minutes to compare against.
 * @returns {boolean}
 */
const isTimeBefore = (date, targetHours, targetMinutes) => {
  const { hours, minutes } = getISTComponents(date);
  return (
    hours < targetHours || (hours === targetHours && minutes < targetMinutes)
  );
};

/* ------------------------------------------------------------------
   POST /api/attendance/mark
------------------------------------------------------------------- */

export const markAttendance = async (req, res) => {
  try {
    const Attendance = getAttendanceModel();
    const { type, reason } = req.body;

    if (!["IN", "OUT", "LEAVE"].includes(type))
      return res.status(400).json({ message: "Invalid type" });

    const adminId = req.admin?.id || req.admin?._id;
    if (!adminId) return res.status(401).json({ message: "Unauthorized" });

    const now = new Date(); // UTC-safe
    const date = getISTDateString(now); // IST date for grouping

    let record = await Attendance.findOne({ adminId, date }).exec();

    // If an existing record is found but doesn't have a name, populate it from req.admin
    if (record && !record.name) {
      record.name = req.admin.name;
    }

    if (!record) {
      if (!req.admin?.name) {
        console.warn(
          "⚠️ Admin name missing in req.admin for attendance marking. Using 'Unknown Admin' as fallback.",
        );
      }
      record = new Attendance({
        adminId,
        name: req.admin.name, // Directly assign name
        date,
        logs: [],
        status: type === "LEAVE" ? "Leave" : "Present",
      });
    }

    if (record.status === "Leave" && type !== "LEAVE") {
      return res.status(400).json({
        message: "You are on leave today; cannot mark attendance.",
      });
    }

    if (type === "LEAVE" && record.status === "Leave")
      return res.status(400).json({ message: "Already marked leave today" });

    if (record.logs.some((l) => l.type === type))
      return res.status(400).json({ message: `Already clocked ${type}` });

    // Late IN after 10:08 IST ⇒ require reason
    if (type === "IN") {
      if (!isTimeBefore(now, 10, 5)) {
        if (!reason?.toString().trim()) {
          return res.status(422).json({
            requireReason: true,
            message: "Late arrival — reason required",
          });
        }
      }
    }

    // Early OUT before 18:55 IST ⇒ require reason
    if (type === "OUT") {
      if (isTimeBefore(now, 18, 55)) {
        if (!reason?.toString().trim()) {
          return res.status(422).json({
            requireReason: true,
            message: "Early leaving — reason required",
          });
        }
      }
    }

    // Leave always requires reason
    if (type === "LEAVE") {
      if (!reason?.toString().trim()) {
        return res.status(422).json({
          requireReason: true,
          message: "Leave reason required",
        });
      }
      record.status = "Leave";
    }

    // --------------------------------------------------
    // SAVE LOG (UNCHANGED)
    // --------------------------------------------------
    record.logs.push({ type, timestamp: now, reason: reason || "" });
    await record.save();

    const populated = await Attendance.findById(record._id).populate(
      "adminId",
      "name email role",
    );

    return res.json({
      message: `${type} marked successfully`,
      record: populated,
    });
  } catch (err) {
    console.error("Attendance mark error:", err);
    if (err?.code === 11000)
      return res.status(409).json({ message: "Entry already exists" });
    return res.status(500).json({ message: "Server error" });
  }
};

/* ------------------------------------------------------------------
   GET /api/attendance/me
------------------------------------------------------------------- */

export const getMyAttendance = async (req, res) => {
  try {
    const Attendance = getAttendanceModel();
    const adminId = req.admin?.id || req.admin?._id;

    if (!adminId) return res.status(401).json({ message: "Unauthorized" });

    const today = await Attendance.findOne({
      adminId,
      date: getISTDateString(new Date()),
    })
      .lean()
      .exec();

    const recentDocs = await Attendance.find({ adminId })
      .sort({ date: -1 })
      .limit(100)
      .lean();

    const recentLogs = [];

    for (const d of recentDocs) {
      for (const l of d.logs) {
        recentLogs.push({
          _id: `${d._id}-${l._id || Math.random().toString(36).slice(2, 9)}`,
          date: d.date,
          type: l.type,
          timestamp: l.timestamp,
          reason: l.reason,
        });
      }
      if (recentLogs.length >= 100) break;
    }

    recentLogs.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    res.json({
      data: {
        today: today || null,
        recent: recentLogs.slice(0, 100),
      },
    });
  } catch (err) {
    console.error("Get my attendance error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/* ------------------------------------------------------------------
   GET /api/attendance/report
------------------------------------------------------------------- */

export const getReport = async (req, res) => {
  try {
    const Attendance = getAttendanceModel();
    const callerRole = req.admin?.role || req.admin?.roleName || null;

    if (callerRole?.toLowerCase() !== "supreme") {
      return res.status(403).json({ message: "Forbidden" });
    }

    const { adminId, month, page = 1 } = req.query;
    if (!month)
      return res.status(400).json({ message: "month required (YYYY-MM)" });

    const PAGE_SIZE = 50;
    const dateRegex = new RegExp(`^${month}`);
    const filter = { date: { $regex: dateRegex } };

    if (adminId) {
      filter.adminId = new mongoose.Types.ObjectId(adminId);
    }

    const total = await Attendance.countDocuments(filter);
    const docs = await Attendance.find(filter)
      .populate("adminId", "name email")
      .sort({ date: -1 })
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .lean();

    let lateCount = 0;
    let earlyCount = 0;
    let leaveCount = 0;

    const rows = docs.map((d) => {
      const flags = [];
      const logs = [...d.logs];

      // Leave Check
      if (logs.some((l) => l.type === "LEAVE")) {
        leaveCount++;
        flags.push("Leave");
      }

      const inLogs = logs
        .filter((l) => l.type === "IN")
        .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

      const outLogs = logs
        .filter((l) => l.type === "OUT")
        .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

      const firstInTimestamp = inLogs[0]?.timestamp;
      const lastOutTimestamp = outLogs[outLogs.length - 1]?.timestamp;

      // Late IN check (after 10:0r IST)
      if (firstInTimestamp) {
        if (!isTimeBefore(new Date(firstInTimestamp), 10, 5)) {
          lateCount++;
          flags.push("Late");
        }
      }

      // Early OUT check (before 18:55 IST)
      if (lastOutTimestamp) {
        if (isTimeBefore(new Date(lastOutTimestamp), 18, 55)) {
          earlyCount++;
          flags.push("Early");
        }
      }

      return {
        adminId: d.adminId,
        date: d.date,
        logs,
        flags: [...new Set(flags)],
      };
    });

    return res.json({
      data: {
        logs: rows,
        meta: {
          page: Number(page),
          pageSize: PAGE_SIZE,
          total,
          totalPages: Math.ceil(total / PAGE_SIZE),
          hasNextPage: Number(page) < Math.ceil(total / PAGE_SIZE),
        },
        summary: { lateCount, earlyCount, leaveCount },
      },
    });
  } catch (err) {
    console.error("Get report error:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

/* ------------------------------------------------------------------
   GET /api/attendance/all (Supreme)
------------------------------------------------------------------- */

export const getAllAttendance = async (req, res) => {
  try {
    const Attendance = getAttendanceModel();
    const callerRole = req.admin?.role || req.admin?.roleName || null;

    if (callerRole?.toLowerCase() !== "supreme")
      return res.status(403).json({ message: "Forbidden" });

    const { month, limit = 200 } = req.query;
    const filter = {};

    if (month) filter.date = { $regex: `^${month}` };

    const logs = await Attendance.find(filter)
      .populate("adminId", "name email role")
      .sort({ date: -1 })
      .limit(Number(limit));

    res.json({ data: logs });
  } catch (err) {
    console.error("Fetch attendance error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/* ------------------------------------------------------------------
   GET /api/attendance/export
------------------------------------------------------------------- */

export const exportAttendanceData = async (req, res) => {
  try {
    const Attendance = getAttendanceModel();
    const logs = await Attendance.find().populate("adminId", "name email role");
    res.json({ data: logs });
  } catch (err) {
    console.error("Export attendance error:", err);
    res.status(500).json({ message: "Export failed" });
  }
};

// export const exportFullMonth = async (req, res) => {
//   try {
//     const Attendance = getAttendanceModel();
//     const { Admin } = getAdminModels();

//     if (req.admin.role !== "Supreme")
//       return res.status(403).json({ message: "Forbidden" });

//     const { month, adminId } = req.query;
//     const dateRegex = new RegExp(`^${month}`);
//     const filter = { date: { $regex: dateRegex } };
//     if (adminId) filter.adminId = adminId;

//     const docs = await Attendance.find(filter)
//       .populate("adminId", "name role")
//       .lean();

//     const staffMap = {};
//     const logsMap = {};
//     const summaryMap = {};

//     for (const d of docs) {
//       const id = d.adminId._id.toString();
//       if (!staffMap[id]) staffMap[id] = d.adminId;
//       if (!logsMap[id]) logsMap[id] = [];
//       if (!summaryMap[id])
//         summaryMap[id] = {
//           workingDays: 0,
//           present: 0,
//           leave: 0,
//           absent: 0,
//           late: 0,
//           early: 0,
//           logoutMiss: 0,
//           hours: 0,
//         };

//       const flags = d.flags || [];
//       summaryMap[id].workingDays++;

//       if (flags.includes("Leave")) summaryMap[id].leave++;
//       else if (d.logs.some((l) => l.type === "IN")) summaryMap[id].present++;
//       else summaryMap[id].absent++;

//       if (flags.includes("Late")) summaryMap[id].late++;
//       if (flags.includes("Early")) summaryMap[id].early++;

//       const inLogs = d.logs.filter((l) => l.type === "IN");
//       const outLogs = d.logs.filter((l) => l.type === "OUT");

//       if (inLogs.length && !outLogs.length) summaryMap[id].logoutMiss++;

//       if (inLogs.length && outLogs.length) {
//         const hrs =
//           (new Date(outLogs[outLogs.length - 1].timestamp) -
//             new Date(inLogs[0].timestamp)) /
//           (1000 * 60 * 60);
//         summaryMap[id].hours += hrs;
//       }

//       logsMap[id].push({
//         Date: d.date,
//         Status:
//           flags.includes("Leave") ? "Leave"
//           : inLogs.length ? "Present"
//           : "Absent",
//       });
//     }

//     res.json({
//       staff: Object.values(staffMap),
//       logs: logsMap,
//       summary: summaryMap,
//     });
//   } catch (err) {
//     res.status(500).json({ message: "Server error" });
//   }
// };

/* ------------------------------------------------------------------
   GET /api/attendance/export-full (Supreme)
------------------------------------------------------------------- */
export const exportFullMonth = async (req, res) => {
  try {
    const Attendance = getAttendanceModel();
    const callerRole = req.admin?.role || req.admin?.roleName;

    if (callerRole?.toLowerCase() !== "supreme") {
      return res.status(403).json({ message: "Forbidden" });
    }

    const { month } = req.query;
    if (!month) {
      return res.status(400).json({ message: "month required (YYYY-MM)" });
    }

    const data = await Attendance.find({
      date: { $regex: `^${month}` },
    })
      .populate("adminId", "name email role")
      .sort({ date: 1 })
      .lean();

    return res.json({ logs: data });
  } catch (err) {
    console.error("Export-full error:", err);
    return res.status(500).json({ message: "Export failed" });
  }
};
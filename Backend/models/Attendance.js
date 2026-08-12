// models/Attendance.js
import mongoose from "mongoose";

export default function getAttendanceModel() {
  const conn =
    global.dbConnections?.adminCore ||
    mongoose.connections.find((c) => c.name === "AdminCore") ||
    mongoose;

  if (!conn)
    throw new Error("AdminCore DB connection not found for Attendance model");

  if (conn.models && conn.models.Attendance) return conn.model("Attendance");

  const LogSchema = new mongoose.Schema(
    {
      type: {
        type: String,
        enum: ["IN", "OUT", "LEAVE", "ABSENT"],
        required: true,
      },
      timestamp: { type: Date, required: true, default: () => new Date() },
      reason: { type: String, default: "" },
    },
    { _id: true },
  );

  const AttendanceSchema = new mongoose.Schema({
    adminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      required: true,
    },
    name: {
      type: String,
      required: true,
    },
    date: { type: String, required: true }, // YYYY-MM-DD
    logs: [LogSchema],
    status: {
      type: String,
      enum: ["Present", "Leave", "Absent"],
      default: "Present",
    },
    createdAt: { type: Date, default: Date.now },
  });

  AttendanceSchema.index({ adminId: 1, date: 1 }, { unique: true });

  return conn.model("Attendance", AttendanceSchema);
}
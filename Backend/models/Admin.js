// models/Admin.js
import mongoose from "mongoose";
import bcrypt from "bcrypt";

// Admin Schema
const AdminSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  },
  passwordHash: { type: String, required: true },
  role: { type: String, default: "Admin" },
  profilePicture: { type: String, default: "" },
  permissions: {
    attendance: { type: Boolean, default: false },
    exams: { type: Boolean, default: false },
    studentLeads: { type: Boolean, default: false },
    scholarships: { type: Boolean, default: false },
    collaborations: { type: Boolean, default: false },
    recruitments: { type: Boolean, default: false },
    security: { type: Boolean, default: false },
    mouUploads: { type: Boolean, default: false },
    tasks: { type: Boolean, default: false },
    "academic-partners": { type: Boolean, default: false },
    frp: { type: Boolean, default: false },
    payroll: { type: Boolean, default: false },
  },

  createdAt: { type: Date, default: Date.now },
});

AdminSchema.index({ role: 1 });

AdminSchema.methods.comparePassword = async function (password) {
  return bcrypt.compare(password, this.passwordHash);
};

// Supreme Admin Schema
const SupremeAdminSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true },
  role: { type: String, default: "Supreme" },
  profilePicture: { type: String, default: "" },
  createdAt: { type: Date, default: Date.now },
});

export function getAdminModels() {
  const conn =
    global.dbConnections?.adminCore ||
    mongoose.connections.find((c) => c.name === "AdminCore") ||
    mongoose;

  const Admin = conn.models.Admin || conn.model("Admin", AdminSchema);
  const SupremeAdmin =
    conn.models.SupremeAdmin || conn.model("SupremeAdmin", SupremeAdminSchema);

  return { Admin, SupremeAdmin };
}

// /controllers/securityController.js
import bcrypt from "bcrypt";
import { getAdminModels } from "../models/Admin.js";

// ➕ Add new admin
export const addAdmin = async (req, res) => {
  try {
    if (req.admin?.role !== "Supreme") {
      return res.status(403).json({ message: "Forbidden: Only Supreme Admin can add new admins" });
    }

    const { Admin, SupremeAdmin } = getAdminModels();

    const { name, role, email, password, permissions } = req.body;

    const existing = await Admin.findOne({ email });
    if (existing)
      return res.status(409).json({ message: "Email already exists" });

    const hash = await bcrypt.hash(password, 10);

    const admin = await Admin.create({
      name,
      role: role || "Admin",
      email,
      passwordHash: hash,
      permissions,
    });

    res.json({ message: "✅ Admin added successfully", admin });
  } catch (err) {
    console.error("Add admin error:", err);
    res.status(500).json({ message: "Failed to create admin" });
  }
};

// 📋 Get all admins (for Supreme view)
export const getAllAdmins = async (req, res) => {
  try {
    const { Admin, SupremeAdmin } = getAdminModels();

    const data = await Admin.find()
      .select("-passwordHash")
      .sort({ createdAt: -1 });
    res.json({ data });
  } catch (err) {
    res.status(500).json({ message: "Fetch failed" });
  }
};

// ✏️ Edit admin permissions
export const updateAdminPermissions = async (req, res) => {
  try {
    if (req.admin?.role !== "Supreme") {
      return res.status(403).json({ message: "Forbidden: Only Supreme Admin can update permissions" });
    }

    const { Admin, SupremeAdmin } = getAdminModels();

    const { id } = req.params;
    const { permissions } = req.body;

    const admin = await Admin.findById(id);
    if (!admin) return res.status(404).json({ message: "Admin not found" });

    admin.permissions = permissions;
    await admin.save();

    res.json({ message: "✅ Permissions updated", admin });
  } catch (err) {
    res.status(500).json({ message: "Update failed" });
  }
};

// ❌ Delete admin (Supreme only)
export const deleteAdmin = async (req, res) => {
  try {
    if (req.admin?.role !== "Supreme") {
      return res.status(403).json({ message: "Forbidden: Only Supreme Admin can delete admins" });
    }

    const { Admin, SupremeAdmin } = getAdminModels();

    const { id } = req.params;
    await Admin.findByIdAndDelete(id);
    res.json({ message: "Admin deleted successfully" });
  } catch (err) {
    res.status(500).json({ message: "Delete failed" });
  }
};

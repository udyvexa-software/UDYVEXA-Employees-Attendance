import { getAdminModels } from "../models/Admin.js";
import { getRoleModel } from "../models/Role.js";
import bcrypt from "bcrypt";
import mongoose from "mongoose";

// ➕ Create Admin
export const createAdmin = async (req, res) => {
  try {
    if (req.admin?.role !== "Supreme") {
      return res.status(403).json({ message: "Forbidden: Only Supreme Admin can create admins" });
    }

    const { Admin, SupremeAdmin } = getAdminModels();

    const { name, email, password, role, permissions } = req.body;
    const existing = await Admin.findOne({ email });
    if (existing)
      return res.status(400).json({ message: "Admin already exists" });

    const passwordHash = await bcrypt.hash(password, 10);
    const admin = await Admin.create({
      name,
      email,
      passwordHash,
      role: role || "Admin",
      permissions,
    });

    res.status(201).json({ message: "Admin created", admin });
  } catch (err) {
    console.error("❌ Create admin error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// ➕ Create Supreme Admin
export const createSupremeAdmin = async (req, res) => {
  try {
    if (req.admin?.role !== "Supreme") {
      return res.status(403).json({ message: "Forbidden: Only Supreme Admin can create supreme admins" });
    }

    const { SupremeAdmin } = getAdminModels();

    const { name, email, password } = req.body;
    const existing = await SupremeAdmin.findOne({ email });
    if (existing)
      return res.status(400).json({ message: "Supreme Admin already exists" });

    const passwordHash = await bcrypt.hash(password, 10);
    const supremeAdmin = await SupremeAdmin.create({
      name,
      email,
      passwordHash,
      role: "Supreme",
    });

    res.status(201).json({ message: "Supreme Admin created", supremeAdmin });
  } catch (err) {
    console.error("❌ Create supreme admin error:", err);
    res.status(500).json({ message: "Server error" });
  }
};


// SupremeAdmins
export const getSupremeAdmins = async (req, res) => {
  try {
    const { SupremeAdmin } = getAdminModels();
    const supremeAdmins = await SupremeAdmin.find()
      .select("-passwordHash")
      .sort({ createdAt: -1 })
      .lean();
    res.json({ data: supremeAdmins });
  } catch (err) {
    console.error("❌ Fetch supreme admins error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// 📋 Get all admins
export const getAdmins = async (req, res) => {
  try {
    const { Admin } = getAdminModels();

    const admins = await Admin.find()
      .select("-passwordHash")
      .sort({ createdAt: -1 })
      .lean();
    res.json({ data: admins });
  } catch (err) {
    console.error("❌ Fetch admins error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// Get Subordinates
export const getSubordinates = async (req, res) => {
  try {
    const { Admin } = getAdminModels();
    const Role = getRoleModel();
    const currentUserRoleName = req.admin.role;

    if (currentUserRoleName === "Supreme") {
        const admins = await Admin.find({}, "name role _id");
        return res.json({ data: admins });
    }

    // 1. Find current user's role
    const currentUserRole = await Role.findOne({ name: currentUserRoleName });
    if (!currentUserRole) {
      return res.json({ data: [] });
    }

    // 2. Find roles that report to this role
    const subordinateRoles = await Role.find({ reportsTo: currentUserRole._id });
    if (subordinateRoles.length === 0) {
      return res.json({ data: [] });
    }
    
    // Create regex for case-insensitive matching
    const subordinateRoleNamesRegex = subordinateRoles.map(r => new RegExp(`^${r.name}$`, "i"));

    // 3. Find users with these roles
    const subordinates = await Admin.find({ role: { $in: subordinateRoleNamesRegex } }, "name role _id");
    
    res.json({ data: subordinates });
  } catch (err) {
    console.error("❌ Get subordinates error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// Get Assigners (Potential "Assigned By" users)
export const getAssigners = async (req, res) => {
  try {
    const { Admin, SupremeAdmin } = getAdminModels();
    const Role = getRoleModel();
    const currentUserRoleName = req.admin.role;

    // 1. Always include Supreme Admins
    const supremeAdmins = await SupremeAdmin.find({}, "name role _id");
    
    // Filter out the specific Supreme Admin (Test Mail)
    const filteredSupremeAdmins = supremeAdmins.filter(admin => admin._id.toString() !== "6923ee0b16caab6453570965");

    let managers = [];
    const processedRoleIds = new Set();

    if (currentUserRoleName !== "Supreme") {
      let currentRole = await Role.findOne({ name: currentUserRoleName });
      
      // Traverse upwards
      while (currentRole && currentRole.reportsTo) {
        const reportId = currentRole.reportsTo.toString();
        
        // Prevent cycles
        if (processedRoleIds.has(reportId)) break; 
        processedRoleIds.add(reportId);

        const managerRole = await Role.findById(reportId);
        if (managerRole) {
           // Case insensitive match
           const admins = await Admin.find({ role: { $regex: new RegExp(`^${managerRole.name}$`, "i") } }, "name role _id");
           managers.push(...admins);
           currentRole = managerRole;
        } else {
           break; 
        }
      }
    }

    // Combine and deduplicate
    const combined = [
      ...filteredSupremeAdmins.map(a => ({ _id: a._id.toString(), name: a.name, role: "Supreme" })),
      ...managers.map(a => ({ _id: a._id.toString(), name: a.name, role: a.role }))
    ];

    // Simple deduplication by ID
    const uniqueAssigners = Array.from(new Map(combined.map(item => [item._id, item])).values());

    res.json({ data: uniqueAssigners });
  } catch (err) {
    console.error("❌ Get assigners error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// ⚙️ Update Admin (name, email, password, role, permissions)
export const updateAdminPermissions = async (req, res) => {
  try {
    if (req.admin?.role !== "Supreme") {
      return res.status(403).json({ message: "Forbidden: Only Supreme Admin can modify admin permissions" });
    }

    const { Admin, SupremeAdmin } = getAdminModels();
    const { id } = req.params;
    const updateData = req.body;

    // If password provided, hash it before saving
    if (updateData.password) {
      const bcrypt = await import("bcrypt");
      updateData.passwordHash = await bcrypt.hash(updateData.password, 10);
      delete updateData.password;
    }

    const updatedAdmin = await Admin.findByIdAndUpdate(id, updateData, {
      new: true,
    });

    if (!updatedAdmin)
      return res.status(404).json({ message: "Admin not found" });

    res.json({ message: "Admin updated successfully", admin: updatedAdmin });
  } catch (err) {
    console.error("❌ Update Admin Error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// ❌ Delete Admin
export const deleteAdmin = async (req, res) => {
  try {
    if (req.admin?.role !== "Supreme") {
      return res.status(403).json({ message: "Forbidden: Only Supreme Admin can delete admins" });
    }

    const { Admin, SupremeAdmin } = getAdminModels();
    const { id } = req.params;
    const deleted = await Admin.findByIdAndDelete(id);
    if (!deleted) return res.status(404).json({ message: "Admin not found" });

    res.json({ message: "Admin deleted successfully" });
  } catch (err) {
    console.error("❌ Delete Admin Error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// 🖼️ Upload Profile Picture
export const uploadProfilePicture = async (req, res) => {
  try {
    const { Admin, SupremeAdmin } = getAdminModels();
    const adminId = req.admin?._id || req.admin?.id;
    const { profilePicture } = req.body;

    if (!adminId) {
      return res.status(400).json({ message: "Admin session ID missing" });
    }

    const role = req.admin?.role;
    let updatedAdmin = null;

    if (role === "Supreme") {
      updatedAdmin = await SupremeAdmin.findByIdAndUpdate(
        adminId,
        { profilePicture },
        { new: true }
      );
    } else {
      updatedAdmin = await Admin.findByIdAndUpdate(
        adminId,
        { profilePicture },
        { new: true }
      );
    }

    if (!updatedAdmin) {
      updatedAdmin = await Admin.findByIdAndUpdate(adminId, { profilePicture }, { new: true });
      if (!updatedAdmin) {
        updatedAdmin = await SupremeAdmin.findByIdAndUpdate(adminId, { profilePicture }, { new: true });
      }
    }

    if (!updatedAdmin) {
      return res.status(404).json({ message: "Admin user record not found in database" });
    }

    res.json({
      message: "Profile picture uploaded successfully",
      profilePicture: updatedAdmin.profilePicture,
    });
  } catch (err) {
    console.error("❌ Upload profile picture error:", err);
    res.status(500).json({ message: "Failed to upload profile picture", error: err.message });
  }
};

// 🔑 Change Password
export const changePassword = async (req, res) => {
  try {
    const { Admin, SupremeAdmin } = getAdminModels();
    const adminId = req.admin?._id || req.admin?.id;
    const { oldPassword, newPassword } = req.body;

    if (!adminId) {
      return res.status(400).json({ message: "Admin session ID missing" });
    }

    let admin = await Admin.findById(adminId);
    if (!admin) {
      admin = await SupremeAdmin.findById(adminId);
    }

    if (!admin) {
      return res.status(404).json({ message: "Admin user record not found in database" });
    }

    const isMatch = await bcrypt.compare(oldPassword, admin.passwordHash);
    if (!isMatch) {
      return res.status(400).json({ message: "Incorrect old password" });
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    admin.passwordHash = passwordHash;
    await admin.save();

    res.json({ message: "Password changed successfully" });
  } catch (err) {
    console.error("❌ Change password error:", err);
    res.status(500).json({ message: "Failed to change password", error: err.message });
  }
};

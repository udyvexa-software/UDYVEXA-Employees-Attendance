// controllers/securityController.js
import bcrypt from "bcrypt";
import { supabase } from "../config/supabaseClient.js";
import { emitSecurityRealtimeEvent } from "../services/realtimeService.js";

const formatAdminRecord = (admin) => {
  if (!admin) return null;
  return {
    _id: admin.id,
    id: admin.id,
    name: admin.name,
    email: admin.email,
    role: admin.role || "Admin",
    profilePicture: admin.profile_picture || admin.profilePicture || "",
    permissions: admin.permissions || {},
    status: admin.status || "active",
    department: admin.department || "",
    designation: admin.designation || "",
    phone: admin.phone || "",
    createdAt: admin.created_at || admin.createdAt,
    updatedAt: admin.updated_at || admin.updatedAt,
  };
};

// ➕ Add new admin
export const addAdmin = async (req, res) => {
  try {
    if (req.admin?.role !== "Supreme") {
      return res.status(403).json({ message: "Forbidden: Only Supreme Admin can add new admins" });
    }

    const { name, role, email, password, permissions } = req.body || {};

    if (!email || !password || !name) {
      return res.status(400).json({ message: "Name, email and password are required" });
    }

    const { data: existing } = await supabase
      .from("admins")
      .select("id")
      .ilike("email", email.trim())
      .maybeSingle();

    if (existing) {
      return res.status(409).json({ message: "Email already exists" });
    }

    const hash = await bcrypt.hash(password, 10);

    const { data: created, error } = await supabase
      .from("admins")
      .insert([
        {
          name: name.trim(),
          role: role || "Admin",
          email: email.trim().toLowerCase(),
          password_hash: hash,
          permissions: permissions || {},
        },
      ])
      .select()
      .single();

    if (error) {
      console.error("Add admin error:", error.message);
      return res.status(500).json({ message: "Failed to create admin", error: error.message });
    }

    const formatted = formatAdminRecord(created);
    emitSecurityRealtimeEvent({
      eventName: "ADMIN_EVENT",
      type: "ADMIN_CREATED",
      record: formatted,
    }).catch((e) => console.error("Realtime security addAdmin emit failed:", e));

    res.json({ message: "✅ Admin added successfully", admin: formatted });
  } catch (err) {
    console.error("Add admin error:", err);
    res.status(500).json({ message: "Failed to create admin", error: err.message });
  }
};

// 📋 Get all admins (for Supreme or Security-permitted view)
export const getAllAdmins = async (req, res) => {
  try {
    if (req.admin?.role !== "Supreme" && !req.admin?.permissions?.security) {
      return res.status(403).json({ message: "Forbidden: Security access required" });
    }

    const { data: admins, error } = await supabase
      .from("admins")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Fetch admins error:", error.message);
      return res.status(500).json({ message: "Fetch failed", error: error.message });
    }

    const data = (admins || []).map(formatAdminRecord);
    res.json({ data });
  } catch (err) {
    res.status(500).json({ message: "Fetch failed", error: err.message });
  }
};

// ✏️ Edit admin permissions
export const updateAdminPermissions = async (req, res) => {
  try {
    if (req.admin?.role !== "Supreme") {
      return res.status(403).json({ message: "Forbidden: Only Supreme Admin can update permissions" });
    }

    const { id } = req.params;
    const { permissions } = req.body || {};

    const { data: admin, error } = await supabase
      .from("admins")
      .update({ permissions, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select()
      .maybeSingle();

    if (error || !admin) {
      return res.status(404).json({ message: "Admin not found or update failed" });
    }

    const formatted = formatAdminRecord(admin);
    emitSecurityRealtimeEvent({
      eventName: "ADMIN_EVENT",
      type: "ADMIN_UPDATED",
      record: formatted,
    }).catch((e) => console.error("Realtime security update emit failed:", e));

    res.json({ message: "✅ Permissions updated", admin: formatted });
  } catch (err) {
    res.status(500).json({ message: "Update failed", error: err.message });
  }
};

// ❌ Delete admin (Supreme only)
export const deleteAdmin = async (req, res) => {
  try {
    if (req.admin?.role !== "Supreme") {
      return res.status(403).json({ message: "Forbidden: Only Supreme Admin can delete admins" });
    }

    const { id } = req.params;
    if (String(id) === String(req.admin?.id)) {
      return res.status(400).json({ message: "You cannot delete your own active account" });
    }

    const { data: deleted, error } = await supabase
      .from("admins")
      .delete()
      .eq("id", id)
      .select("id")
      .maybeSingle();

    if (error) {
      return res.status(500).json({ message: "Delete failed", error: error.message });
    }
    if (!deleted) {
      return res.status(404).json({ message: "Admin not found" });
    }

    emitSecurityRealtimeEvent({
      eventName: "ADMIN_EVENT",
      type: "ADMIN_DELETED",
      id: deleted.id,
    }).catch((e) => console.error("Realtime security delete emit failed:", e));

    res.json({ message: "Admin deleted successfully", id: deleted.id });
  } catch (err) {
    res.status(500).json({ message: "Delete failed", error: err.message });
  }
};

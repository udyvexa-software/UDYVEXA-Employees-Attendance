import bcrypt from "bcrypt";
import { supabase } from "../config/supabaseClient.js";
import { emitSecurityRealtimeEvent } from "../services/realtimeService.js";
import {
  normalizeEmployeeId,
  normalizeDoj,
  stripProfileMeta,
  extractAdminProfileFields,
  attachProfileMeta,
  isMissingEmployeeColumnError,
} from "../utils/adminProfileFields.js";

const SUPREME_DEFAULT_PERMISSIONS = {
  attendance: true,
  "leave-management": true,
  tasks: true,
  payroll: true,
  recruitments: true,
  collaborations: true,
  security: true,
  mouUploads: true,
};

const formatAdminRecord = (admin) => {
  if (!admin) return null;
  const { employeeId, doj, hybridEnabled, cleanPermissions } = extractAdminProfileFields(admin);
  return {
    _id: admin.id,
    id: admin.id,
    name: admin.name,
    email: admin.email,
    role: admin.role || "Admin",
    employeeId,
    doj,
    hybridEnabled,
    profilePicture: admin.profile_picture || admin.profilePicture || "",
    permissions: cleanPermissions,
    status: admin.status || "active",
    department: admin.department || "",
    designation: admin.designation || "",
    phone: admin.phone || "",
    createdAt: admin.created_at || admin.createdAt,
  };
};

const insertAdminWithProfileFallback = async (baseRow, employeeId, doj, hybridEnabled = false) => {
  const cleanEmpId = normalizeEmployeeId(employeeId);
  const cleanDoj = normalizeDoj(doj);
  const isHybrid = Boolean(hybridEnabled);
  const permsWithHybrid = attachProfileMeta(baseRow.permissions, { hybridEnabled: isHybrid });

  const primaryAttempt = await supabase
    .from("admins")
    .insert([
      {
        ...baseRow,
        permissions: permsWithHybrid,
        employee_id: cleanEmpId,
        doj: cleanDoj,
        hybrid_enabled: isHybrid,
      },
    ])
    .select()
    .single();

  if (!isMissingEmployeeColumnError(primaryAttempt.error)) {
    return primaryAttempt;
  }

  return supabase
    .from("admins")
    .insert([
      {
        ...baseRow,
        permissions: attachProfileMeta(baseRow.permissions, {
          employeeId: cleanEmpId,
          doj: cleanDoj,
          hybridEnabled: isHybrid,
        }),
      },
    ])
    .select()
    .single();
};

// ➕ Create Admin
export const createAdmin = async (req, res) => {
  try {
    if (req.admin?.role !== "Supreme") {
      return res.status(403).json({ message: "Forbidden: Only Supreme Admin can create admins" });
    }

    const { name, email, password, role, permissions, employeeId, doj, hybridEnabled } = req.body || {};
    const trimmedName = typeof name === "string" ? name.trim() : "";
    const trimmedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";

    if (!trimmedName || !trimmedEmail || !password) {
      return res.status(400).json({ message: "Name, email, and password are required" });
    }

    const { data: existing } = await supabase
      .from("admins")
      .select("id")
      .ilike("email", trimmedEmail)
      .maybeSingle();

    if (existing)
      return res.status(400).json({ message: "Admin already exists" });

    const passwordHash = await bcrypt.hash(password, 10);
    const { data: created, error } = await insertAdminWithProfileFallback(
      {
        name: trimmedName,
        email: trimmedEmail,
        password_hash: passwordHash,
        role: role || "Admin",
        permissions: permissions || {},
      },
      employeeId,
      doj,
      Boolean(hybridEnabled)
    );

    if (error) {
      return res.status(500).json({ message: "Error creating admin", error: error.message });
    }

    const formatted = formatAdminRecord(created);
    emitSecurityRealtimeEvent({
      eventName: "ADMIN_EVENT",
      type: "ADMIN_CREATED",
      record: formatted,
    }).catch((e) => console.error("Realtime admin create emit failed:", e));

    res.status(201).json({ message: "Admin created", admin: formatted });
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

    const { name, email, password, permissions, employeeId, doj } = req.body || {};
    const trimmedName = typeof name === "string" ? name.trim() : "";
    const trimmedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";

    if (!trimmedName || !trimmedEmail || !password) {
      return res.status(400).json({ message: "Name, email, and password are required" });
    }

    const { data: existing } = await supabase
      .from("admins")
      .select("id")
      .ilike("email", trimmedEmail)
      .maybeSingle();

    if (existing)
      return res.status(400).json({ message: "Supreme Admin already exists" });

    const passwordHash = await bcrypt.hash(password, 10);
    const { data: created, error } = await insertAdminWithProfileFallback(
      {
        name: trimmedName,
        email: trimmedEmail,
        password_hash: passwordHash,
        role: "Supreme",
        permissions: permissions || SUPREME_DEFAULT_PERMISSIONS,
      },
      employeeId,
      doj
    );

    if (error) {
      return res.status(500).json({ message: "Error creating supreme admin", error: error.message });
    }

    const formatted = formatAdminRecord(created);
    emitSecurityRealtimeEvent({
      eventName: "ADMIN_EVENT",
      type: "ADMIN_CREATED",
      record: formatted,
    }).catch((e) => console.error("Realtime supreme admin create emit failed:", e));

    res.status(201).json({ message: "Supreme Admin created", supremeAdmin: formatted });
  } catch (err) {
    console.error("❌ Create supreme admin error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// SupremeAdmins
export const getSupremeAdmins = async (req, res) => {
  try {
    if (req.admin?.role !== "Supreme" && !req.admin?.permissions?.security) {
      return res.status(403).json({ message: "Forbidden: Security access required" });
    }

    const { data: admins, error } = await supabase
      .from("admins")
      .select("*")
      .eq("role", "Supreme")
      .order("name", { ascending: true });

    if (error) throw error;
    res.json({ data: (admins || []).map(formatAdminRecord) });
  } catch (err) {
    console.error("❌ Fetch supreme admins error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// 📋 Get all admins
export const getAdmins = async (req, res) => {
  try {
    if (req.admin?.role !== "Supreme" && !req.admin?.permissions?.security) {
      return res.status(403).json({ message: "Forbidden: Security access required" });
    }

    const { data: admins, error } = await supabase
      .from("admins")
      .select("*")
      .order("name", { ascending: true });

    if (error) throw error;
    res.json({ data: (admins || []).map(formatAdminRecord) });
  } catch (err) {
    console.error("❌ Fetch admins error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// Get Subordinates
export const getSubordinates = async (req, res) => {
  try {
    const { data: admins, error } = await supabase
      .from("admins")
      .select("id, name, role")
      .order("name", { ascending: true });

    if (error) throw error;

    const seen = new Set();
    const formatted = [];
    (admins || []).forEach((a) => {
      if (a.id && !seen.has(a.id)) {
        seen.add(a.id);
        formatted.push({
          _id: a.id,
          id: a.id,
          name: a.name,
          role: a.role,
        });
      }
    });

    res.json({ data: formatted });
  } catch (err) {
    console.error("❌ Get subordinates error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// Get Assigners (Potential "Assigned By" users - restricted to Supreme Admin)
export const getAssigners = async (req, res) => {
  try {
    const { data: supremeAdmins, error } = await supabase
      .from("admins")
      .select("id, name, email, role")
      .eq("role", "Supreme");

    if (error) throw error;

    let targetAdmin =
      supremeAdmins && supremeAdmins.length > 0
        ? supremeAdmins.find(
            (a) =>
              a.name.toLowerCase().includes("super admin") ||
              a.name.toLowerCase().includes("supreme")
          ) || supremeAdmins[0]
        : null;

    if (!targetAdmin) {
      const { data: namedAdmin } = await supabase
        .from("admins")
        .select("id, name, email, role")
        .ilike("name", "%Super Admin%")
        .maybeSingle();
      targetAdmin = namedAdmin;
    }

    const defaultId = targetAdmin?.id || "9f9a6dce-b328-4197-a1d0-c4956ae11eec";
    const defaultName = "UDYVEXA Super Admin (Supreme)";

    const formatted = [
      {
        _id: defaultId,
        id: defaultId,
        name: defaultName,
        rawName: targetAdmin?.name || "UDYVEXA Super Admin",
        role: "Supreme",
        label: defaultName,
      },
    ];

    res.json({ data: formatted });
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

    const { id } = req.params;
    const body = req.body || {};
    const updateData = { updated_at: new Date().toISOString() };

    const isSelf = String(id) === String(req.admin?.id);
    if (isSelf) {
      if (body.role !== undefined && body.role !== "Supreme") {
        return res.status(400).json({ message: "You cannot demote your own Supreme Admin role" });
      }
      if (body.status !== undefined && String(body.status).toLowerCase() !== "active") {
        return res.status(400).json({ message: "You cannot deactivate your own active account" });
      }
    }

    if (body.name !== undefined) {
      const trimmed = String(body.name).trim();
      if (!trimmed) return res.status(400).json({ message: "Name cannot be empty" });
      updateData.name = trimmed;
    }
    if (body.email !== undefined) {
      const trimmedEmail = String(body.email).trim().toLowerCase();
      if (!trimmedEmail) return res.status(400).json({ message: "Email cannot be empty" });
      updateData.email = trimmedEmail;
    }
    if (body.role !== undefined) updateData.role = body.role || "Admin";
    if (body.department !== undefined) updateData.department = body.department;
    if (body.designation !== undefined) updateData.designation = body.designation;
    if (body.phone !== undefined) updateData.phone = body.phone;
    if (body.status !== undefined) updateData.status = body.status;

    const hasProfileFieldUpdate =
      body.employeeId !== undefined ||
      body.doj !== undefined ||
      body.permissions !== undefined ||
      body.hybridEnabled !== undefined;

    let existingProfile = null;
    if (hasProfileFieldUpdate) {
      const { data: currentRow } = await supabase
        .from("admins")
        .select("permissions")
        .eq("id", id)
        .maybeSingle();
      existingProfile = extractAdminProfileFields(currentRow || {});
    }

    const nextHybridEnabled =
      body.hybridEnabled !== undefined
        ? Boolean(body.hybridEnabled)
        : Boolean(existingProfile?.hybridEnabled);

    if (body.permissions !== undefined || body.hybridEnabled !== undefined) {
      const basePerms =
        body.permissions !== undefined
          ? body.permissions
          : existingProfile?.cleanPermissions || {};
      const existingMetaEmpId =
        body.employeeId !== undefined
          ? normalizeEmployeeId(body.employeeId)
          : existingProfile?.employeeId || "";
      const existingMetaDoj =
        body.doj !== undefined
          ? normalizeDoj(body.doj)
          : existingProfile?.doj || "";

      const cleaned = attachProfileMeta(basePerms, {
        ...(existingProfile?.employeeId || existingProfile?.doj
          ? { employeeId: existingMetaEmpId, doj: existingMetaDoj }
          : {}),
        hybridEnabled: nextHybridEnabled,
      });
      updateData.permissions = cleaned;
    }

    if (body.employeeId !== undefined) {
      updateData.employee_id = normalizeEmployeeId(body.employeeId);
    }
    if (body.doj !== undefined) {
      updateData.doj = normalizeDoj(body.doj);
    }
    if (body.hybridEnabled !== undefined) {
      updateData.hybrid_enabled = Boolean(body.hybridEnabled);
    }

    if (body.password) {
      updateData.password_hash = await bcrypt.hash(body.password, 10);
    }

    if (body.profilePicture !== undefined) {
      updateData.profile_picture = body.profilePicture;
    }

    let { data: updated, error } = await supabase
      .from("admins")
      .update(updateData)
      .eq("id", id)
      .select()
      .maybeSingle();

    if (isMissingEmployeeColumnError(error)) {
      const fallbackData = { ...updateData };
      delete fallbackData.employee_id;
      delete fallbackData.doj;
      delete fallbackData.hybrid_enabled;

      const basePerms = stripProfileMeta(
        body.permissions !== undefined
          ? body.permissions
          : existingProfile?.cleanPermissions || {}
      );
      fallbackData.permissions = attachProfileMeta(basePerms, {
        employeeId:
          body.employeeId !== undefined
            ? normalizeEmployeeId(body.employeeId)
            : existingProfile?.employeeId || "",
        doj:
          body.doj !== undefined
            ? normalizeDoj(body.doj)
            : existingProfile?.doj || "",
        hybridEnabled: nextHybridEnabled,
      });

      const retry = await supabase
        .from("admins")
        .update(fallbackData)
        .eq("id", id)
        .select()
        .maybeSingle();
      updated = retry.data;
      error = retry.error;
    }

    if (error) {
      return res.status(500).json({ message: error.message || "Update failed" });
    }
    if (!updated) {
      return res.status(404).json({ message: "Admin not found" });
    }

    const formatted = formatAdminRecord(updated);
    emitSecurityRealtimeEvent({
      eventName: "ADMIN_EVENT",
      type: "ADMIN_UPDATED",
      record: formatted,
    }).catch((e) => console.error("Realtime admin update emit failed:", e));

    res.json({ message: "Admin updated successfully", admin: formatted });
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
      return res.status(500).json({ message: error.message || "Delete failed" });
    }
    if (!deleted) {
      return res.status(404).json({ message: "Admin not found" });
    }

    emitSecurityRealtimeEvent({
      eventName: "ADMIN_EVENT",
      type: "ADMIN_DELETED",
      id: deleted.id,
    }).catch((e) => console.error("Realtime admin delete emit failed:", e));

    res.json({ message: "Admin deleted successfully", id: deleted.id });
  } catch (err) {
    console.error("❌ Delete Admin Error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// 🖼️ Upload Profile Picture
export const uploadProfilePicture = async (req, res) => {
  try {
    const adminId = req.admin?.id || req.admin?._id;
    const { profilePicture } = req.body || {};

    if (!adminId) {
      return res.status(400).json({ message: "Admin session ID missing" });
    }

    if (typeof profilePicture !== "string" || !profilePicture.trim()) {
      return res.status(400).json({ message: "Valid profile picture is required" });
    }

    const trimmedPic = profilePicture.trim();
    const isDataImage = /^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(trimmedPic);
    const isHttpUrl = /^https?:\/\//i.test(trimmedPic);
    if (!isDataImage && !isHttpUrl) {
      return res.status(400).json({ message: "Profile picture must be a valid image data URI or URL" });
    }
    if (trimmedPic.length > 2 * 1024 * 1024) {
      return res.status(413).json({ message: "Profile picture is too large (max 2 MB)" });
    }

    const { data: updated, error } = await supabase
      .from("admins")
      .update({ profile_picture: trimmedPic, updated_at: new Date().toISOString() })
      .eq("id", adminId)
      .select()
      .single();

    if (error || !updated) {
      return res.status(404).json({ message: "Admin user record not found in database" });
    }

    res.json({
      message: "Profile picture uploaded successfully",
      profilePicture: updated.profile_picture || updated.profilePicture,
    });
  } catch (err) {
    console.error("❌ Upload profile picture error:", err);
    res.status(500).json({ message: "Failed to upload profile picture", error: err.message });
  }
};

// 🔑 Change Password
export const changePassword = async (req, res) => {
  try {
    const adminId = req.admin?.id || req.admin?._id;
    const { oldPassword, newPassword } = req.body || {};

    if (!adminId) {
      return res.status(400).json({ message: "Admin session ID missing" });
    }

    if (typeof oldPassword !== "string" || !oldPassword || typeof newPassword !== "string" || !newPassword.trim()) {
      return res.status(400).json({ message: "Old password and new password are required" });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ message: "New password must be at least 6 characters long" });
    }

    const { data: admin, error } = await supabase
      .from("admins")
      .select("*")
      .eq("id", adminId)
      .single();

    if (error || !admin) {
      return res.status(404).json({ message: "Admin user record not found in database" });
    }

    const isMatch = await bcrypt.compare(oldPassword, admin.password_hash || admin.passwordHash || "");
    if (!isMatch) {
      return res.status(400).json({ message: "Incorrect old password" });
    }

    const newPasswordHash = await bcrypt.hash(newPassword, 10);
    const { error: updateErr } = await supabase
      .from("admins")
      .update({ password_hash: newPasswordHash, updated_at: new Date().toISOString() })
      .eq("id", adminId);

    if (updateErr) {
      return res.status(500).json({ message: "Failed to update password", error: updateErr.message });
    }

    res.json({ message: "Password changed successfully" });
  } catch (err) {
    console.error("❌ Change password error:", err);
    res.status(500).json({ message: "Failed to change password", error: err.message });
  }
};

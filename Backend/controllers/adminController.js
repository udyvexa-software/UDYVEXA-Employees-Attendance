import bcrypt from "bcrypt";
import { supabase } from "../config/supabaseClient.js";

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
  };
};

// ➕ Create Admin
export const createAdmin = async (req, res) => {
  try {
    if (req.admin?.role !== "Supreme") {
      return res.status(403).json({ message: "Forbidden: Only Supreme Admin can create admins" });
    }

    const { name, email, password, role, permissions } = req.body;
    
    const { data: existing } = await supabase
      .from("admins")
      .select("id")
      .ilike("email", email.trim())
      .single();

    if (existing)
      return res.status(400).json({ message: "Admin already exists" });

    const passwordHash = await bcrypt.hash(password, 10);
    const { data: created, error } = await supabase
      .from("admins")
      .insert([
        {
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password_hash: passwordHash,
          role: role || "Admin",
          permissions: permissions || {},
        },
      ])
      .select()
      .single();

    if (error) {
      return res.status(500).json({ message: "Error creating admin", error: error.message });
    }

    res.status(201).json({ message: "Admin created", admin: formatAdminRecord(created) });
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

    const { name, email, password } = req.body;
    const { data: existing } = await supabase
      .from("admins")
      .select("id")
      .ilike("email", email.trim())
      .single();

    if (existing)
      return res.status(400).json({ message: "Supreme Admin already exists" });

    const passwordHash = await bcrypt.hash(password, 10);
    const { data: created, error } = await supabase
      .from("admins")
      .insert([
        {
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password_hash: passwordHash,
          role: "Supreme",
        },
      ])
      .select()
      .single();

    if (error) {
      return res.status(500).json({ message: "Error creating supreme admin", error: error.message });
    }

    res.status(201).json({ message: "Supreme Admin created", supremeAdmin: formatAdminRecord(created) });
  } catch (err) {
    console.error("❌ Create supreme admin error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// SupremeAdmins
export const getSupremeAdmins = async (req, res) => {
  try {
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
    const updateData = { ...req.body };

    if (updateData.password) {
      updateData.password_hash = await bcrypt.hash(updateData.password, 10);
      delete updateData.password;
    }

    if (updateData.profilePicture !== undefined) {
      updateData.profile_picture = updateData.profilePicture;
      delete updateData.profilePicture;
    }

    const { data: updated, error } = await supabase
      .from("admins")
      .update(updateData)
      .eq("id", id)
      .select()
      .single();

    if (error || !updated) {
      return res.status(404).json({ message: "Admin not found or update failed" });
    }

    res.json({ message: "Admin updated successfully", admin: formatAdminRecord(updated) });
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
    const { error } = await supabase.from("admins").delete().eq("id", id);

    if (error) {
      return res.status(404).json({ message: "Admin not found or delete failed" });
    }

    res.json({ message: "Admin deleted successfully" });
  } catch (err) {
    console.error("❌ Delete Admin Error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// 🖼️ Upload Profile Picture
export const uploadProfilePicture = async (req, res) => {
  try {
    const adminId = req.admin?.id || req.admin?._id;
    const { profilePicture } = req.body;

    if (!adminId) {
      return res.status(400).json({ message: "Admin session ID missing" });
    }

    const { data: updated, error } = await supabase
      .from("admins")
      .update({ profile_picture: profilePicture })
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
    const { oldPassword, newPassword } = req.body;

    if (!adminId) {
      return res.status(400).json({ message: "Admin session ID missing" });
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
    await supabase.from("admins").update({ password_hash: newPasswordHash }).eq("id", adminId);

    res.json({ message: "Password changed successfully" });
  } catch (err) {
    console.error("❌ Change password error:", err);
    res.status(500).json({ message: "Failed to change password", error: err.message });
  }
};

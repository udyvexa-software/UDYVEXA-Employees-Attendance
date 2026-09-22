// controllers/roleController.js
import { supabase } from "../config/supabaseClient.js";

const formatRoleRecord = (r) => {
  if (!r) return null;
  return {
    _id: r.id,
    id: r.id,
    name: r.name,
    type: r.type || "Employee",
    reportsTo: r.reports_to || r.reportsTo || null,
    permissions: r.permissions || {},
    createdAt: r.created_at || r.createdAt,
    updatedAt: r.updated_at || r.updatedAt,
  };
};

// Get all roles
export const getRoles = async (req, res) => {
  try {
    const { data: roles, error } = await supabase
      .from("roles")
      .select("*")
      .order("created_at", { ascending: true });

    if (error) {
      console.error("Get roles error:", error.message);
      return res.status(500).json({ message: "Failed to fetch roles" });
    }

    const formatted = (roles || []).map(formatRoleRecord);
    res.json({ data: formatted });
  } catch (err) {
    console.error("Get roles error:", err);
    res.status(500).json({ message: "Failed to fetch roles" });
  }
};

// Create a new role
export const createRole = async (req, res) => {
  try {
    if (req.admin?.role !== "Supreme") {
      return res.status(403).json({ message: "Forbidden: Only Supreme Admin can create roles" });
    }

    const { name, type, reportsTo } = req.body || {};

    if (!name) return res.status(400).json({ message: "Role name is required" });

    const { data: existing } = await supabase
      .from("roles")
      .select("id")
      .eq("name", name.trim())
      .maybeSingle();

    if (existing) return res.status(400).json({ message: "Role already exists" });

    let insertPayload = {
      name: name.trim(),
      type: type || "Employee",
    };
    if (reportsTo) {
      insertPayload.reports_to = reportsTo;
    }

    let { data: role, error } = await supabase
      .from("roles")
      .insert([insertPayload])
      .select()
      .single();

    if (error) {
      console.warn("Create role initial attempt failed, attempting fallback:", error.message);
      // Fallback if 'type' or 'reports_to' columns are missing in Supabase roles table
      const fallbackResult = await supabase
        .from("roles")
        .insert([{ name: name.trim() }])
        .select()
        .single();

      role = fallbackResult.data;
      error = fallbackResult.error;
    }

    if (error) {
      console.error("Create role error:", error.message);
      return res.status(500).json({ message: error.message || "Failed to create role" });
    }

    res.json({ message: "Role created", data: formatRoleRecord(role) });
  } catch (err) {
    console.error("Create role error:", err);
    res.status(500).json({ message: "Failed to create role", error: err.message });
  }
};

// Update role (specifically for hierarchy or name changes)
export const updateRole = async (req, res) => {
  try {
    if (req.admin?.role !== "Supreme") {
      return res.status(403).json({ message: "Forbidden: Only Supreme Admin can update roles" });
    }

    const { id } = req.params;
    const { name, type, reportsTo } = req.body || {};

    const updatePayload = { updated_at: new Date().toISOString() };
    if (name) updatePayload.name = name.trim();
    if (type) updatePayload.type = type;
    if (reportsTo !== undefined) updatePayload.reports_to = reportsTo;

    let { data: role, error } = await supabase
      .from("roles")
      .update(updatePayload)
      .eq("id", id)
      .select()
      .single();

    if (error && (type || reportsTo !== undefined)) {
      console.warn("Update role initial attempt failed, attempting fallback without hierarchy columns:", error.message);
      const fallbackPayload = { updated_at: new Date().toISOString() };
      if (name) fallbackPayload.name = name.trim();
      const fallbackResult = await supabase
        .from("roles")
        .update(fallbackPayload)
        .eq("id", id)
        .select()
        .single();

      role = fallbackResult.data;
      error = fallbackResult.error;
    }

    if (error || !role) {
      return res.status(404).json({ message: "Role not found or update failed", error: error?.message });
    }

    res.json({ message: "Role updated", data: formatRoleRecord(role) });
  } catch (err) {
    console.error("Update role error:", err);
    res.status(500).json({ message: "Failed to update role", error: err.message });
  }
};

// Delete role
export const deleteRole = async (req, res) => {
  try {
    if (req.admin?.role !== "Supreme") {
      return res.status(403).json({ message: "Forbidden: Only Supreme Admin can delete roles" });
    }

    const { id } = req.params;

    const { data: children } = await supabase
      .from("roles")
      .select("id")
      .eq("reports_to", id);

    if (children && children.length > 0) {
      return res.status(400).json({
        message: "Cannot delete this role because other roles report to it. Please reassign them first.",
      });
    }

    const { error } = await supabase.from("roles").delete().eq("id", id);
    if (error) {
      return res.status(500).json({ message: "Failed to delete role" });
    }

    res.json({ message: "Role deleted" });
  } catch (err) {
    console.error("Delete role error:", err);
    res.status(500).json({ message: "Failed to delete role" });
  }
};

// Get assigners for a specific user (based on their role)
export const getAssigners = async (req, res) => {
  try {
    const requestingUserRoleName = req.admin?.role;

    // 1. Always fetch Supreme Admins
    const { data: supremeAdmins } = await supabase
      .from("admins")
      .select("id, name, email, role")
      .eq("role", "Supreme");

    // 2. Determine if the user has a "Manager"
    let potentialManagers = [];

    if (requestingUserRoleName) {
      const { data: userRoleObj } = await supabase
        .from("roles")
        .select("reports_to")
        .eq("name", requestingUserRoleName)
        .single();

      if (userRoleObj && userRoleObj.reports_to) {
        const { data: managerRole } = await supabase
          .from("roles")
          .select("name")
          .eq("id", userRoleObj.reports_to)
          .single();

        if (managerRole && managerRole.name) {
          const { data: managers } = await supabase
            .from("admins")
            .select("id, name, email, role")
            .eq("role", managerRole.name);

          potentialManagers = managers || [];
        }
      }
    }

    const assigners = [
      ...(supremeAdmins || []).map((a) => ({
        _id: a.id,
        id: a.id,
        name: a.name,
        email: a.email,
        role: "Supreme Admin",
        type: "Supreme",
      })),
      ...(potentialManagers || []).map((a) => ({
        _id: a.id,
        id: a.id,
        name: a.name,
        email: a.email,
        role: a.role,
        type: "Manager",
      })),
    ];

    res.json({ data: assigners });
  } catch (err) {
    console.error("Get assigners error:", err);
    res.status(500).json({ message: "Failed to fetch assigners" });
  }
};

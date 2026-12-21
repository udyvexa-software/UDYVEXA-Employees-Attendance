// controllers/roleController.js
import { supabase } from "../config/supabaseClient.js";
import { emitSecurityRealtimeEvent } from "../services/realtimeService.js";
import { getTeamLeadForMember } from "../utils/teamLeadHelper.js";

const VALID_ROLE_TYPES = new Set(["Employee", "Manager"]);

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

// Detect if assigning parentId as reports_to for roleId would create a cycle
const wouldCreateHierarchyCycle = async (roleId, parentId) => {
  if (!parentId) return false;
  if (String(roleId) === String(parentId)) return true;

  const { data: allRoles, error } = await supabase
    .from("roles")
    .select("id, reports_to");

  if (error || !allRoles) return false;

  const parentMap = new Map(
    allRoles.map((r) => [String(r.id), r.reports_to ? String(r.reports_to) : null])
  );

  const visited = new Set([String(roleId)]);
  let current = String(parentId);

  while (current) {
    if (visited.has(current)) return true;
    visited.add(current);
    current = parentMap.get(current) || null;
  }

  return false;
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
    const trimmedName = typeof name === "string" ? name.trim() : "";

    if (!trimmedName) {
      return res.status(400).json({ message: "Role name is required" });
    }

    const normalizedType = VALID_ROLE_TYPES.has(type) ? type : "Employee";

    const { data: existing, error: existingErr } = await supabase
      .from("roles")
      .select("id")
      .ilike("name", trimmedName)
      .maybeSingle();

    if (existingErr) {
      console.error("Check existing role error:", existingErr.message);
      return res.status(500).json({ message: "Failed to validate role name" });
    }

    if (existing) {
      return res.status(400).json({ message: "Role already exists" });
    }

    const insertPayload = {
      name: trimmedName,
      type: normalizedType,
    };
    if (reportsTo) {
      insertPayload.reports_to = reportsTo;
    }

    let { data: role, error } = await supabase
      .from("roles")
      .insert([insertPayload])
      .select()
      .single();

    if (error && /column .* does not exist/i.test(error.message || "")) {
      console.warn("Create role initial attempt failed, attempting fallback:", error.message);
      // Fallback if 'type' or 'reports_to' columns are missing in Supabase roles table
      const fallbackResult = await supabase
        .from("roles")
        .insert([{ name: trimmedName }])
        .select()
        .single();

      role = fallbackResult.data;
      error = fallbackResult.error;
    }

    if (error) {
      console.error("Create role error:", error.message);
      return res.status(400).json({ message: error.message || "Failed to create role" });
    }

    const formatted = formatRoleRecord(role);
    emitSecurityRealtimeEvent({
      eventName: "ROLE_EVENT",
      type: "ROLE_CREATED",
      record: formatted,
    }).catch((e) => console.error("Realtime role create emit failed:", e));

    res.status(201).json({ message: "Role created", data: formatted });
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

    const trimmedName = typeof name === "string" ? name.trim() : undefined;
    if (name !== undefined && !trimmedName) {
      return res.status(400).json({ message: "Role name cannot be empty" });
    }

    if (trimmedName) {
      const { data: duplicate } = await supabase
        .from("roles")
        .select("id")
        .ilike("name", trimmedName)
        .neq("id", id)
        .maybeSingle();

      if (duplicate) {
        return res.status(400).json({ message: "Another role with this name already exists" });
      }
    }

    if (reportsTo !== undefined && reportsTo !== null) {
      if (String(reportsTo) === String(id)) {
        return res.status(400).json({ message: "A role cannot report to itself" });
      }
      const createsCycle = await wouldCreateHierarchyCycle(id, reportsTo);
      if (createsCycle) {
        return res.status(400).json({ message: "Invalid hierarchy: circular reporting is not allowed" });
      }
    }

    const { data: existingRole } = await supabase
      .from("roles")
      .select("id, name")
      .eq("id", id)
      .maybeSingle();

    if (!existingRole) {
      return res.status(404).json({ message: "Role not found" });
    }

    const updatePayload = { updated_at: new Date().toISOString() };
    if (trimmedName) updatePayload.name = trimmedName;
    if (type !== undefined) {
      if (!VALID_ROLE_TYPES.has(type)) {
        return res.status(400).json({ message: "Invalid role type. Must be Employee or Manager" });
      }
      updatePayload.type = type;
    }
    if (reportsTo !== undefined) updatePayload.reports_to = reportsTo || null;

    let { data: role, error } = await supabase
      .from("roles")
      .update(updatePayload)
      .eq("id", id)
      .select()
      .maybeSingle();

    if (error && (type || reportsTo !== undefined) && /column .* does not exist/i.test(error.message || "")) {
      console.warn("Update role initial attempt failed, attempting fallback without hierarchy columns:", error.message);
      const fallbackPayload = { updated_at: new Date().toISOString() };
      if (trimmedName) fallbackPayload.name = trimmedName;
      const fallbackResult = await supabase
        .from("roles")
        .update(fallbackPayload)
        .eq("id", id)
        .select()
        .maybeSingle();

      role = fallbackResult.data;
      error = fallbackResult.error;
    }

    if (error) {
      return res.status(400).json({ message: error.message || "Failed to update role" });
    }

    if (!role) {
      return res.status(404).json({ message: "Role not found" });
    }

    // Keep admins.role synchronized if the role was renamed
    if (trimmedName && existingRole.name && trimmedName !== existingRole.name) {
      await supabase
        .from("admins")
        .update({ role: trimmedName, updated_at: new Date().toISOString() })
        .eq("role", existingRole.name);
    }

    const formatted = formatRoleRecord(role);
    emitSecurityRealtimeEvent({
      eventName: "ROLE_EVENT",
      type: "ROLE_UPDATED",
      record: formatted,
    }).catch((e) => console.error("Realtime role update emit failed:", e));

    res.json({ message: "Role updated", data: formatted });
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

    const { data: targetRole } = await supabase
      .from("roles")
      .select("id, name")
      .eq("id", id)
      .maybeSingle();

    if (!targetRole) {
      return res.status(404).json({ message: "Role not found" });
    }

    const { data: assignedAdmins } = await supabase
      .from("admins")
      .select("id")
      .eq("role", targetRole.name)
      .limit(1);

    if (assignedAdmins && assignedAdmins.length > 0) {
      return res.status(400).json({
        message: `Cannot delete role "${targetRole.name}" because users are still assigned to it. Please reassign them first.`,
      });
    }

    const { data: children } = await supabase
      .from("roles")
      .select("id")
      .eq("reports_to", id);

    if (children && children.length > 0) {
      return res.status(400).json({
        message: "Cannot delete this role because other roles report to it. Please reassign them first.",
      });
    }

    const { data: deleted, error } = await supabase
      .from("roles")
      .delete()
      .eq("id", id)
      .select("id")
      .maybeSingle();

    if (error) {
      return res.status(500).json({ message: error.message || "Failed to delete role" });
    }

    if (!deleted) {
      return res.status(404).json({ message: "Role not found" });
    }

    emitSecurityRealtimeEvent({
      eventName: "ROLE_EVENT",
      type: "ROLE_DELETED",
      id: deleted.id,
    }).catch((e) => console.error("Realtime role delete emit failed:", e));

    res.json({ message: "Role deleted", id: deleted.id });
  } catch (err) {
    console.error("Delete role error:", err);
    res.status(500).json({ message: "Failed to delete role" });
  }
};

// Get assigners for a specific user (restricted to Supreme Admin for daily updates)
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

    const currentUserId = req.admin?.id || req.admin?._id;
    if (currentUserId && req.admin?.role !== "Supreme") {
      try {
        const myTeamLead = await getTeamLeadForMember(currentUserId);
        if (myTeamLead && String(myTeamLead.id) !== String(defaultId)) {
          const tlLabel = `${myTeamLead.name} (Team Lead)`;
          formatted.push({
            _id: myTeamLead.id,
            id: myTeamLead.id,
            name: tlLabel,
            rawName: myTeamLead.name,
            role: "Team Lead",
            label: tlLabel,
          });
        }
      } catch (tlErr) {
        console.warn("⚠️ Failed to resolve employee team lead for assigners:", tlErr.message);
      }
    }

    res.json({ data: formatted });
  } catch (err) {
    console.error("Get assigners error:", err);
    res.status(500).json({ message: "Failed to fetch assigners" });
  }
};

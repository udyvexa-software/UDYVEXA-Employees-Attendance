import { supabase } from "../config/supabaseClient.js";
import {
  extractAdminProfileFields,
  attachProfileMeta,
} from "./adminProfileFields.js";

export const isMissingTeamLeadTableError = (error) => {
  if (!error) return false;
  const code = String(error.code || "");
  const msg = String(error.message || "");
  return (
    code === "42P01" ||
    code === "PGRST205" ||
    /team_lead_members/i.test(msg)
  );
};

export const isTeamLeadUser = (admin) => Boolean(admin?.isTeamLead);

export const canManageTasks = (admin) =>
  admin?.role === "Supreme" || Boolean(admin?.isTeamLead);

export const normalizeMemberIds = (rawIds, excludeId = null) => {
  if (!Array.isArray(rawIds)) return [];
  const excludeStr = excludeId ? String(excludeId).trim() : "";
  const seen = new Set();
  const result = [];
  for (const val of rawIds) {
    const id = String(val || "").trim();
    if (!id || id === excludeStr || seen.has(id)) continue;
    seen.add(id);
    result.push(id);
  }
  return result;
};

/**
 * Returns a map of teamLeadId -> memberId[] and memberId -> teamLeadId.
 * Falls back to admins.permissions.__profile.teamMemberIds if the
 * team_lead_members table has not been migrated yet.
 */
export const getAllTeamLeadMappings = async () => {
  const leadToMembers = new Map();
  const memberToLead = new Map();

  const { data: rows, error } = await supabase
    .from("team_lead_members")
    .select("team_lead_id, member_id");

  if (!error) {
    for (const row of rows || []) {
      const tlId = String(row.team_lead_id);
      const memId = String(row.member_id);
      if (!leadToMembers.has(tlId)) leadToMembers.set(tlId, []);
      leadToMembers.get(tlId).push(memId);
      memberToLead.set(memId, tlId);
    }
    return { leadToMembers, memberToLead, usingFallback: false };
  }

  if (!isMissingTeamLeadTableError(error)) {
    throw error;
  }

  const { data: admins, error: adminsErr } = await supabase
    .from("admins")
    .select("id, permissions");
  if (adminsErr) throw adminsErr;

  for (const a of admins || []) {
    const tlId = String(a.id);
    const { isTeamLead, fallbackTeamMemberIds } = extractAdminProfileFields(a);
    if (!isTeamLead && fallbackTeamMemberIds.length === 0) continue;
    const valid = normalizeMemberIds(fallbackTeamMemberIds, tlId);
    if (valid.length > 0) {
      leadToMembers.set(tlId, valid);
      for (const memId of valid) {
        if (!memberToLead.has(memId)) {
          memberToLead.set(memId, tlId);
        }
      }
    }
  }

  return { leadToMembers, memberToLead, usingFallback: true };
};

/**
 * Returns the assigned candidate IDs for a given Team Lead.
 */
export const getTeamMemberIds = async (teamLeadId) => {
  if (!teamLeadId) return [];
  const tlIdStr = String(teamLeadId).trim();

  const { data: rows, error } = await supabase
    .from("team_lead_members")
    .select("member_id")
    .eq("team_lead_id", tlIdStr);

  if (!error) {
    return (rows || []).map((r) => String(r.member_id));
  }

  if (!isMissingTeamLeadTableError(error)) {
    throw error;
  }

  const { data: adminRow, error: adminErr } = await supabase
    .from("admins")
    .select("permissions")
    .eq("id", tlIdStr)
    .maybeSingle();
  if (adminErr) throw adminErr;

  const { fallbackTeamMemberIds } = extractAdminProfileFields(adminRow || {});
  return normalizeMemberIds(fallbackTeamMemberIds, tlIdStr);
};

/**
 * Returns the single Team Lead admin record assigned to a given employee, or null.
 */
export const getTeamLeadForMember = async (memberId) => {
  if (!memberId) return null;
  const memIdStr = String(memberId).trim();

  const { data: row, error } = await supabase
    .from("team_lead_members")
    .select("team_lead_id")
    .eq("member_id", memIdStr)
    .maybeSingle();

  let tlId = null;

  if (!error) {
    tlId = row?.team_lead_id || null;
  } else if (isMissingTeamLeadTableError(error)) {
    const { memberToLead } = await getAllTeamLeadMappings();
    tlId = memberToLead.get(memIdStr) || null;
  } else {
    throw error;
  }

  if (!tlId) return null;

  const { data: tlAdmin } = await supabase
    .from("admins")
    .select("id, name, email, role, status, permissions, is_team_lead")
    .eq("id", tlId)
    .maybeSingle();

  if (!tlAdmin) return null;
  if (tlAdmin.status && String(tlAdmin.status).toLowerCase() !== "active") {
    return null;
  }

  const { isTeamLead } = extractAdminProfileFields(tlAdmin);
  if (!isTeamLead) return null;

  return {
    _id: tlAdmin.id,
    id: tlAdmin.id,
    name: tlAdmin.name,
    email: tlAdmin.email,
    role: tlAdmin.role,
  };
};

/**
 * Replaces the team members assigned to a TL, enforcing the single-TL rule
 * (any member newly assigned to this TL is automatically moved off their previous TL).
 */
export const setTeamLeadMembers = async (teamLeadId, rawMemberIds = []) => {
  const tlIdStr = String(teamLeadId).trim();
  const cleanIds = normalizeMemberIds(rawMemberIds, tlIdStr);

  // Validate that all IDs correspond to real admins
  let validIds = cleanIds;
  if (cleanIds.length > 0) {
    const { data: existingAdmins, error: lookupErr } = await supabase
      .from("admins")
      .select("id")
      .in("id", cleanIds);
    if (lookupErr) throw lookupErr;
    const existingSet = new Set((existingAdmins || []).map((a) => String(a.id)));
    validIds = cleanIds.filter((id) => existingSet.has(id));
  }

  // Primary path: relational team_lead_members table
  const deleteOwnRes = await supabase
    .from("team_lead_members")
    .delete()
    .eq("team_lead_id", tlIdStr);

  if (!deleteOwnRes.error) {
    if (validIds.length > 0) {
      // Single-TL rule: remove these members from any other TL first
      const { error: reassignErr } = await supabase
        .from("team_lead_members")
        .delete()
        .in("member_id", validIds);
      if (reassignErr) throw reassignErr;

      const insertRows = validIds.map((memberId) => ({
        team_lead_id: tlIdStr,
        member_id: memberId,
      }));
      const { error: insertErr } = await supabase
        .from("team_lead_members")
        .insert(insertRows);
      if (insertErr) throw insertErr;
    }
    return { teamMemberIds: validIds, usingFallback: false };
  }

  if (!isMissingTeamLeadTableError(deleteOwnRes.error)) {
    throw deleteOwnRes.error;
  }

  // Fallback path (pre-migration): persist inside permissions.__profile.teamMemberIds
  const { data: allAdmins, error: allErr } = await supabase
    .from("admins")
    .select("id, permissions");
  if (allErr) throw allErr;

  const validSet = new Set(validIds);
  const nowIso = new Date().toISOString();

  for (const a of allAdmins || []) {
    const aId = String(a.id);
    const fields = extractAdminProfileFields(a);

    if (aId === tlIdStr) {
      const nextPerms = attachProfileMeta(fields.cleanPermissions, {
        employeeId: fields.employeeId,
        doj: fields.doj,
        hybridEnabled: fields.hybridEnabled,
        isTeamLead: fields.isTeamLead,
        teamMemberIds: validIds,
      });
      await supabase
        .from("admins")
        .update({ permissions: nextPerms, updated_at: nowIso })
        .eq("id", aId);
    } else if (fields.fallbackTeamMemberIds.some((id) => validSet.has(id))) {
      const remaining = fields.fallbackTeamMemberIds.filter((id) => !validSet.has(id));
      const nextPerms = attachProfileMeta(fields.cleanPermissions, {
        employeeId: fields.employeeId,
        doj: fields.doj,
        hybridEnabled: fields.hybridEnabled,
        isTeamLead: fields.isTeamLead,
        teamMemberIds: remaining,
      });
      await supabase
        .from("admins")
        .update({ permissions: nextPerms, updated_at: nowIso })
        .eq("id", aId);
    }
  }

  return { teamMemberIds: validIds, usingFallback: true };
};

/**
 * Removes all candidate assignments when a user's TL access is revoked.
 */
export const clearTeamLeadMembers = async (teamLeadId) => {
  return setTeamLeadMembers(teamLeadId, []);
};

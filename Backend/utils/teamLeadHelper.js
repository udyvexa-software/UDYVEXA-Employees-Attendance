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

export const isMissingTeamLeadNameColumnError = (error) => {
  if (!error) return false;
  const code = String(error.code || "");
  const msg = String(error.message || "");
  return (
    code === "42703" ||
    code === "PGRST204" ||
    /team_lead_name|member_name/i.test(msg)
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

  // Validate that all IDs correspond to real admins and load names for caching
  let validIds = cleanIds;
  const adminNameMap = new Map();
  const idsToFetch = [tlIdStr, ...cleanIds];
  const { data: existingAdmins, error: lookupErr } = await supabase
    .from("admins")
    .select("id, name")
    .in("id", idsToFetch);
  if (lookupErr) throw lookupErr;

  const existingSet = new Set();
  for (const a of existingAdmins || []) {
    const aid = String(a.id);
    existingSet.add(aid);
    adminNameMap.set(aid, a.name || "");
  }
  validIds = cleanIds.filter((id) => existingSet.has(id));
  const tlName = adminNameMap.get(tlIdStr) || "";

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

      const insertRowsWithNames = validIds.map((memberId) => ({
        team_lead_id: tlIdStr,
        team_lead_name: tlName,
        member_id: memberId,
        member_name: adminNameMap.get(memberId) || "",
      }));
      let { error: insertErr } = await supabase
        .from("team_lead_members")
        .insert(insertRowsWithNames);

      // Safe fallback if team_lead_name / member_name columns are not yet migrated
      if (isMissingTeamLeadNameColumnError(insertErr)) {
        const insertRowsBasic = validIds.map((memberId) => ({
          team_lead_id: tlIdStr,
          member_id: memberId,
        }));
        const retry = await supabase
          .from("team_lead_members")
          .insert(insertRowsBasic);
        insertErr = retry.error;
      }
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

/**
 * Keeps cached team_lead_name / member_name synchronized when an admin is renamed.
 * Silently no-ops if the table or name columns have not been migrated yet.
 */
export const syncAdminNameInTeamLeadMembers = async (adminId, newName) => {
  if (!adminId) return;
  const idStr = String(adminId).trim();
  const safeName = String(newName || "");

  const tlRes = await supabase
    .from("team_lead_members")
    .update({ team_lead_name: safeName })
    .eq("team_lead_id", idStr);
  if (
    tlRes.error &&
    !isMissingTeamLeadTableError(tlRes.error) &&
    !isMissingTeamLeadNameColumnError(tlRes.error)
  ) {
    throw tlRes.error;
  }

  const memRes = await supabase
    .from("team_lead_members")
    .update({ member_name: safeName })
    .eq("member_id", idStr);
  if (
    memRes.error &&
    !isMissingTeamLeadTableError(memRes.error) &&
    !isMissingTeamLeadNameColumnError(memRes.error)
  ) {
    throw memRes.error;
  }
};

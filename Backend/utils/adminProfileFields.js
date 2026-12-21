export const normalizeEmployeeId = (val) =>
  String(val || "").trim().toUpperCase();

export const normalizeDoj = (val) => {
  const raw = String(val || "").trim();
  if (!raw) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  const d = new Date(raw);
  return isNaN(d.getTime()) ? raw : d.toISOString().split("T")[0];
};

export const stripProfileMeta = (permissions) => {
  if (!permissions || typeof permissions !== "object" || Array.isArray(permissions)) {
    return {};
  }
  const copy = { ...permissions };
  delete copy.__profile;
  return copy;
};

export const extractAdminProfileFields = (admin) => {
  const meta =
    admin?.permissions && typeof admin.permissions.__profile === "object"
      ? admin.permissions.__profile
      : {};

  const fallbackTeamMemberIds = Array.isArray(meta.teamMemberIds)
    ? [...new Set(meta.teamMemberIds.map((id) => String(id).trim()).filter(Boolean))]
    : [];

  return {
    employeeId: normalizeEmployeeId(
      admin?.employee_id ?? admin?.employeeId ?? meta.employeeId ?? ""
    ),
    doj: normalizeDoj(admin?.doj ?? meta.doj ?? ""),
    hybridEnabled: Boolean(
      admin?.hybrid_enabled ?? admin?.hybridEnabled ?? meta.hybridEnabled ?? false
    ),
    isTeamLead: Boolean(
      admin?.is_team_lead ?? admin?.isTeamLead ?? meta.isTeamLead ?? false
    ),
    fallbackTeamMemberIds,
    cleanPermissions: stripProfileMeta(admin?.permissions),
  };
};

export const attachProfileMeta = (
  permissions,
  { employeeId, doj, hybridEnabled, isTeamLead, teamMemberIds } = {}
) => {
  const cleaned = stripProfileMeta(permissions);
  const meta = {};
  if (employeeId) meta.employeeId = normalizeEmployeeId(employeeId);
  if (doj) meta.doj = normalizeDoj(doj);
  if (typeof hybridEnabled === "boolean" && hybridEnabled) meta.hybridEnabled = true;
  if (typeof isTeamLead === "boolean" && isTeamLead) meta.isTeamLead = true;
  if (Array.isArray(teamMemberIds) && teamMemberIds.length > 0) {
    meta.teamMemberIds = [
      ...new Set(teamMemberIds.map((id) => String(id).trim()).filter(Boolean)),
    ];
  }

  if (Object.keys(meta).length > 0) {
    cleaned.__profile = meta;
  }
  return cleaned;
};

export const isMissingEmployeeColumnError = (error) => {
  if (!error) return false;
  const code = String(error.code || "");
  const msg = String(error.message || "");
  return (
    code === "42703" ||
    code === "PGRST204" ||
    /employee_id|\bdoj\b|hybrid_enabled|is_team_lead/i.test(msg)
  );
};

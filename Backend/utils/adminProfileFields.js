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

  return {
    employeeId: normalizeEmployeeId(
      admin?.employee_id ?? admin?.employeeId ?? meta.employeeId ?? ""
    ),
    doj: normalizeDoj(admin?.doj ?? meta.doj ?? ""),
    hybridEnabled: Boolean(
      admin?.hybrid_enabled ?? admin?.hybridEnabled ?? meta.hybridEnabled ?? false
    ),
    cleanPermissions: stripProfileMeta(admin?.permissions),
  };
};

export const attachProfileMeta = (permissions, { employeeId, doj, hybridEnabled } = {}) => {
  const cleaned = stripProfileMeta(permissions);
  const meta = {};
  if (employeeId) meta.employeeId = normalizeEmployeeId(employeeId);
  if (doj) meta.doj = normalizeDoj(doj);
  if (typeof hybridEnabled === "boolean" && hybridEnabled) meta.hybridEnabled = true;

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
    /employee_id|\bdoj\b|hybrid_enabled/i.test(msg)
  );
};

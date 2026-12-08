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
    cleanPermissions: stripProfileMeta(admin?.permissions),
  };
};

export const isMissingEmployeeColumnError = (error) => {
  if (!error) return false;
  const code = String(error.code || "");
  const msg = String(error.message || "");
  return (
    code === "42703" ||
    code === "PGRST204" ||
    /employee_id|\bdoj\b/i.test(msg)
  );
};

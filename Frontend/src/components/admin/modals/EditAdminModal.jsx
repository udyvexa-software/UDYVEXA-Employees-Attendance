import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import axios from "../../../axiosConfig";
import { XCircle, AlertCircle, Users } from "lucide-react";
import TeamMemberSelector from "./TeamMemberSelector";

const formatPermissionLabel = (key) => {
  if (key === "mouUploads") return "MOU Uploads";
  if (key === "leave-management") return "Leave Management";
  if (key === "placed-employees") return "Employees";
  return key
    .replace(/([A-Z])/g, " $1")
    .replace(/-/g, " ")
    .trim();
};

const EditAdminModal = ({
  admin,
  allAdmins = [],
  onClose,
  onUpdated,
  token,
  roles = [],
  permissionKeys = [],
}) => {
  const isSupremeTarget = admin.role === "Supreme";
  const [form, setForm] = useState(() => {
    // Ensure all possible keys are present
    const completePermissions = Object.fromEntries(
      permissionKeys.map((key) => [
        key,
        key === "leave-management"
          ? admin.permissions?.["leave-management"] ??
            admin.permissions?.attendance ??
            false
          : key === "placed-employees"
          ? admin.permissions?.["placed-employees"] ??
            admin.permissions?.recruitments ??
            false
          : admin.permissions?.[key] || false,
      ])
    );
    return {
      name: admin.name || "",
      role: admin.role || "",
      employeeId: admin.employeeId || "",
      doj: admin.doj || "",
      hybridEnabled: Boolean(admin.hybridEnabled),
      isTeamLead: Boolean(admin.isTeamLead),
      teamMemberIds: Array.isArray(admin.teamMemberIds)
        ? admin.teamMemberIds.map((id) => String(id))
        : [],
      permissions: completePermissions,
    };
  });
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const hasCurrentRoleInList = roles.some((r) => r.name === form.role);

  const handlePermissionToggle = (key) => {
    setForm((prev) => ({
      ...prev,
      permissions: { ...prev.permissions, [key]: !prev.permissions[key] },
    }));
  };

  const handleSave = async () => {
    setErrorMsg("");
    if (!form.name.trim()) {
      setErrorMsg("Full name cannot be empty.");
      return;
    }

    try {
      setSaving(true);
      await axios.put(
        `/admin/${admin._id || admin.id}`,
        {
          name: form.name.trim(),
          role: form.role,
          employeeId: form.employeeId.trim().toUpperCase(),
          doj: form.doj,
          hybridEnabled: Boolean(form.hybridEnabled),
          ...(!isSupremeTarget
            ? {
                isTeamLead: Boolean(form.isTeamLead),
                teamMemberIds: form.isTeamLead ? form.teamMemberIds : [],
              }
            : {}),
          permissions: form.permissions,
        },
        token ? { headers: { Authorization: `Bearer ${token}` } } : undefined
      );
      if (onUpdated) await onUpdated();
      onClose();
    } catch (err) {
      console.error("❌ Update failed:", err);
      setErrorMsg(err.response?.data?.message || "Failed to update admin.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 sm:p-6 overflow-y-auto"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        <motion.div
          className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-200 my-auto"
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
        >
          {/* HEADER */}
          <div className="flex justify-between items-center px-6 py-4 border-b border-slate-200 bg-slate-50/50">
            <div>
              <h3 className="text-xl font-bold text-slate-800">
                Edit Admin — {admin.email}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">Update admin profile details and access permissions</p>
            </div>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
            >
              <XCircle className="w-5 h-5" />
            </button>
          </div>

          <div className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Full Name
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Full Name"
                className="w-full h-10 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all placeholder:text-slate-400"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Role
              </label>
              {roles && roles.length > 0 ? (
                <select
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  className="w-full h-10 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all"
                >
                  <option value="">Select Role</option>
                  {form.role && !hasCurrentRoleInList && (
                    <option value={form.role}>{form.role}</option>
                  )}
                  {roles.map((r) => (
                    <option key={r._id || r.id} value={r.name}>
                      {r.name}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  placeholder="Role"
                  className="w-full h-10 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all placeholder:text-slate-400"
                />
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Employee ID
                </label>
                <input
                  type="text"
                  value={form.employeeId}
                  onChange={(e) =>
                    setForm({ ...form, employeeId: e.target.value.toUpperCase() })
                  }
                  placeholder="e.g. UV-260021"
                  className="w-full h-10 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all placeholder:text-slate-400 uppercase"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Date of Joining
                </label>
                <input
                  type="date"
                  value={form.doj}
                  onChange={(e) => setForm({ ...form, doj: e.target.value })}
                  className="w-full h-10 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-sky-50/70 border border-sky-200/80">
              <div>
                <p className="text-xs font-bold text-slate-800">
                  Hybrid Work Mode Access
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Employee must choose Work from Office or Work from Home daily on Punch IN
                </p>
              </div>
              <button
                type="button"
                aria-label="Toggle Hybrid Work Mode Access"
                onClick={() =>
                  setForm((prev) => ({
                    ...prev,
                    hybridEnabled: !prev.hybridEnabled,
                  }))
                }
                className={`w-11 h-6 rounded-full relative transition-colors shrink-0 cursor-pointer ${
                  form.hybridEnabled ? "bg-[#018ffc]" : "bg-slate-300"
                }`}
              >
                <motion.div
                  layout
                  className="absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow-xs"
                  animate={{ x: form.hybridEnabled ? 20 : 0 }}
                  transition={{ type: "spring", stiffness: 400 }}
                />
              </button>
            </div>

            {!isSupremeTarget && form.role !== "Supreme" && (
              <div className="p-3.5 rounded-xl bg-indigo-50/60 border border-indigo-200/80 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-indigo-600 shrink-0" />
                    <div>
                      <p className="text-xs font-bold text-slate-800">
                        Team Lead (Tasks &amp; Standup Assigner)
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Allows assigning tasks and reviewing/exporting standups for assigned candidates
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label="Toggle Team Lead Access"
                    onClick={() =>
                      setForm((prev) => {
                        const nextTl = !prev.isTeamLead;
                        return {
                          ...prev,
                          isTeamLead: nextTl,
                          teamMemberIds: nextTl ? prev.teamMemberIds : [],
                          permissions: nextTl
                            ? { ...prev.permissions, tasks: true }
                            : prev.permissions,
                        };
                      })
                    }
                    className={`w-11 h-6 rounded-full relative transition-colors shrink-0 cursor-pointer ${
                      form.isTeamLead ? "bg-indigo-600" : "bg-slate-300"
                    }`}
                  >
                    <motion.div
                      layout
                      className="absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow-xs"
                      animate={{ x: form.isTeamLead ? 20 : 0 }}
                      transition={{ type: "spring", stiffness: 400 }}
                    />
                  </button>
                </div>

                {form.isTeamLead && (
                  <div className="pt-2.5 border-t border-indigo-200/70 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 bg-white/80 rounded-lg px-2.5 py-1.5 border border-indigo-100">
                      <span className="text-[10px] text-slate-600">
                        Restrict admin panel to Tasks &amp; Standup only:
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            permissions: Object.fromEntries(
                              permissionKeys.map((k) => [k, k === "tasks"])
                            ),
                          }))
                        }
                        className="px-2 py-0.5 rounded-md bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-semibold transition cursor-pointer shrink-0"
                      >
                        Tasks Only Preset
                      </button>
                    </div>
                    <TeamMemberSelector
                      candidates={allAdmins}
                      excludeUserId={admin._id || admin.id}
                      selectedIds={form.teamMemberIds}
                      onChange={(ids) =>
                        setForm((prev) => ({ ...prev, teamMemberIds: ids }))
                      }
                    />
                  </div>
                )}
              </div>
            )}

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Module Permissions
              </label>
              <div className="max-h-48 overflow-y-auto border border-slate-200 rounded-lg bg-slate-50/50">
                <table className="w-full text-sm">
                  <tbody>
                    {permissionKeys.map((key) => (
                      <tr key={key} className="border-t border-slate-100 first:border-t-0">
                        <td className="py-2.5 px-3 capitalize text-xs font-medium text-slate-700">
                          {formatPermissionLabel(key)}
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <button
                            type="button"
                            onClick={() => handlePermissionToggle(key)}
                            className={`w-11 h-6 rounded-full relative transition-colors ${
                              form.permissions[key]
                                ? "bg-indigo-600"
                                : "bg-slate-300"
                            }`}
                          >
                            <motion.div
                              layout
                              className="absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow-xs"
                              animate={{
                                x: form.permissions[key] ? 20 : 0,
                              }}
                              transition={{ type: "spring", stiffness: 400 }}
                            />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {errorMsg && (
              <div className="p-2.5 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2 text-xs text-red-700">
                <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* FOOTER */}
            <div className="flex justify-end gap-3 pt-4 border-t border-slate-200 mt-6">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-semibold hover:bg-slate-50 transition-colors shadow-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleSave}
                className="px-5 py-2 bg-indigo-600 text-white rounded-lg text-sm font-semibold hover:bg-indigo-700 transition-colors shadow-sm disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default EditAdminModal;

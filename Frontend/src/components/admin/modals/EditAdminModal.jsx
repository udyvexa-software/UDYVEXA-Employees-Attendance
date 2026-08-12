import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import axios from "../../../axiosConfig";
import { XCircle } from "lucide-react";

const EditAdminModal = ({
  admin,
  onClose,
  onUpdated,
  token,
  roles = [],
  permissionKeys = [],
}) => {
  const [form, setForm] = useState(() => {
    // Ensure all possible keys are present
    const completePermissions = Object.fromEntries(
      permissionKeys.map((key) => [key, admin.permissions?.[key] || false])
    );
    return {
      name: admin.name,
      role: admin.role,
      permissions: completePermissions,
    };
  });
  const [saving, setSaving] = useState(false);

  const handlePermissionToggle = (key) => {
    setForm((prev) => ({
      ...prev,
      permissions: { ...prev.permissions, [key]: !prev.permissions[key] },
    }));
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      await axios.put(
        `/admin/${admin._id}`,
        {
          name: form.name,
          role: form.role,
          permissions: form.permissions,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      onUpdated();
      onClose();
    } catch (err) {
      console.error("❌ Update failed:", err);
      alert("Failed to update admin.");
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

          <div className="p-6 space-y-4">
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
                  {roles.map((r) => (
                    <option key={r._id} value={r.name}>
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

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Module Permissions
              </label>
              <div className="max-h-48 overflow-y-auto border border-slate-200 rounded-lg bg-slate-50/50">
                <table className="w-full text-sm">
                  <tbody>
                    {permissionKeys.map((key) => (
                      <tr key={key} className="border-t border-slate-100 first:border-t-0">
                        <td className="py-2.5 px-3 capitalize text-xs font-medium text-slate-700">{key}</td>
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

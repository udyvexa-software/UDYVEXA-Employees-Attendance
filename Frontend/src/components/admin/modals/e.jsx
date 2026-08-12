import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import axios from "axios";
import { XCircle } from "lucide-react";

const EditAdminModal = ({ admin, onClose, onUpdated, token }) => {
  const [form, setForm] = useState({
    name: admin.name,
    role: admin.role,
    permissions: { ...admin.permissions },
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
        className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        <motion.div
          className="bg-white rounded-2xl p-6 w-full max-w-lg shadow-xl relative"
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.8, opacity: 0 }}
        >
          <button
            onClick={onClose}
            className="absolute top-3 right-3 text-slate-400 hover:text-slate-600"
          >
            <XCircle className="w-6 h-6" />
          </button>

          <h3 className="text-xl font-semibold text-indigo-700 mb-4">
            Edit Admin — {admin.email}
          </h3>

          <div className="space-y-3">
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Full Name"
              className="w-full border rounded-lg px-4 py-2"
            />
            <input
              type="text"
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              placeholder="Role"
              className="w-full border rounded-lg px-4 py-2"
            />
          </div>

          <h4 className="mt-4 mb-2 font-medium text-slate-700">Permissions:</h4>
          <div className="max-h-48 overflow-y-auto border rounded-lg">
            <table className="w-full text-sm">
              <tbody>
                {Object.keys(form.permissions).map((key) => (
                  <tr key={key} className="border-t">
                    <td className="py-2 px-3 capitalize">{key}</td>
                    <td className="py-2 px-3 text-center">
                      <button
                        onClick={() => handlePermissionToggle(key)}
                        className={`w-12 h-6 rounded-full relative transition ${
                          form.permissions[key]
                            ? "bg-indigo-600"
                            : "bg-slate-300"
                        }`}
                      >
                        <motion.div
                          layout
                          className="absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow"
                          animate={{
                            x: form.permissions[key] ? 26 : 0,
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

          <div className="mt-5 flex justify-end gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-300 hover:bg-slate-100 transition"
            >
              Cancel
            </button>
            <button
              disabled={saving}
              onClick={handleSave}
              className="px-5 py-2 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition"
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default EditAdminModal;

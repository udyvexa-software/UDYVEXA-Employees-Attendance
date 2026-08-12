import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import axios from "../../../axiosConfig";
import { Trash2, XCircle } from "lucide-react";

const DeleteRoleModal = ({ role, onClose, onDeleted, token }) => {
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    try {
      setDeleting(true);
      await axios.delete(
        `/roles/${role._id}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      onDeleted();
      onClose();
    } catch (err) {
      console.error("❌ Delete failed:", err);
      alert(err.response?.data?.message || "Failed to delete role");
    } finally {
      setDeleting(false);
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
          className="bg-white rounded-2xl p-8 max-w-md text-center shadow-xl"
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.8, opacity: 0 }}
        >
          <XCircle
            onClick={onClose}
            className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 cursor-pointer"
          />
          <Trash2 className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-red-600 mb-2">
            Confirm Delete Role
          </h3>
          <p className="text-slate-600 mb-6">
            Are you sure you want to delete the role{" "}
            <span className="font-medium text-indigo-600">{role.name}</span>?
            <br />
            <span className="text-sm text-red-500 mt-2 block">
              Warning: This might affect the hierarchy.
            </span>
          </p>
          <div className="flex justify-center gap-3">
            <button
              onClick={onClose}
              className="px-5 py-2 rounded-lg border border-slate-300 hover:bg-slate-100 transition"
            >
              Cancel
            </button>
            <button
              disabled={deleting}
              onClick={handleDelete}
              className="px-5 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700 transition"
            >
              {deleting ? "Deleting..." : "Delete"}
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default DeleteRoleModal;

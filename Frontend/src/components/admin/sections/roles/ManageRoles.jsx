import React, { useState } from "react";
import axios from "../../../../axiosConfig";
import { Shield, Trash2, Edit3, Check, X, AlertCircle, CheckCircle2 } from "lucide-react";
import DeleteRoleModal from "../../modals/DeleteRoleModal";

const RoleTable = ({
  title,
  data,
  colorClass,
  editingId,
  editName,
  setEditName,
  editType,
  setEditType,
  savingEdit,
  onStartEdit,
  onCancelEdit,
  onSaveEdit,
  onRequestDelete,
}) => (
  <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-xs flex-1">
    <div className={`p-4 font-bold text-sm tracking-wide border-b ${colorClass}`}>
      {title}
    </div>
    <table className="w-full text-sm">
      <thead className="bg-sky-50/70 text-slate-700 border-b border-sky-100">
        <tr>
          <th className="p-3 text-left font-bold text-xs uppercase tracking-wider">Role Title</th>
          <th className="p-3 text-right font-bold text-xs uppercase tracking-wider">Actions</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-100">
        {data.map((role) => {
          const roleId = role._id || role.id;
          const isEditing = editingId === roleId;
          return (
            <tr key={roleId} className="hover:bg-sky-50/30 transition-colors">
              <td className="p-3 font-semibold text-slate-800 text-xs">
                {isEditing ? (
                  <div className="flex flex-wrap gap-2 items-center">
                    <input
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="border border-slate-300 rounded-lg px-2.5 py-1 text-xs outline-none focus:border-[#018ffc] bg-white flex-1 min-w-[140px]"
                    />
                    <select
                      value={editType}
                      onChange={(e) => setEditType(e.target.value)}
                      className="border border-slate-300 rounded-lg px-2 py-1 text-xs outline-none bg-white font-medium text-slate-700"
                    >
                      <option value="Employee">Employee</option>
                      <option value="Manager">Manager</option>
                    </select>
                  </div>
                ) : (
                  role.name
                )}
              </td>
              <td className="p-3 text-right">
                {isEditing ? (
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      disabled={savingEdit}
                      onClick={() => onSaveEdit(roleId)}
                      aria-label={`Save ${role.name}`}
                      title="Save Role"
                      className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg transition disabled:opacity-50"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={onCancelEdit}
                      aria-label="Cancel edit"
                      title="Cancel"
                      className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-lg transition"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onStartEdit(role)}
                      aria-label={`Edit ${role.name}`}
                      title="Edit Role"
                      className="p-1.5 text-[#018ffc] hover:bg-blue-50 rounded-lg transition"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRequestDelete(role)}
                      aria-label={`Delete ${role.name}`}
                      title="Delete Role"
                      className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </td>
            </tr>
          );
        })}
        {data.length === 0 && (
          <tr>
            <td colSpan={2} className="p-6 text-center text-slate-400 text-xs">
              No {title.toLowerCase()} defined.
            </td>
          </tr>
        )}
      </tbody>
    </table>
  </div>
);

const ManageRoles = ({ roles = [], fetchRoles, onRoleUpsert, token }) => {
  const [newRoleName, setNewRoleName] = useState("");
  const [newRoleType, setNewRoleType] = useState("Employee");
  const [creating, setCreating] = useState(false);
  const [roleToDelete, setRoleToDelete] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState("");
  const [editType, setEditType] = useState("Employee");
  const [savingEdit, setSavingEdit] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const authConfig = token ? { headers: { Authorization: `Bearer ${token}` } } : undefined;

  const showSuccess = (msg) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(""), 3000);
  };

  const handleCreate = async (e) => {
    if (e) e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    const trimmedName = newRoleName.trim();
    if (!trimmedName) {
      setErrorMsg("Please enter a role name.");
      return;
    }

    setCreating(true);
    try {
      const res = await axios.post(
        "/roles",
        { name: trimmedName, type: newRoleType },
        authConfig
      );
      setNewRoleName("");
      if (res.data?.data && onRoleUpsert) {
        onRoleUpsert(res.data.data);
      }
      await fetchRoles();
      showSuccess(`Role "${trimmedName}" added successfully.`);
    } catch (err) {
      console.error("Failed to create role:", err);
      setErrorMsg(
        err.response?.data?.message || "Failed to create role. Please try again."
      );
    } finally {
      setCreating(false);
    }
  };

  const startEdit = (role) => {
    setErrorMsg("");
    setSuccessMsg("");
    setEditingId(role._id || role.id);
    setEditName(role.name || "");
    setEditType(role.type || "Employee");
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditName("");
    setEditType("Employee");
  };

  const handleSaveEdit = async (roleId) => {
    setErrorMsg("");
    const trimmed = editName.trim();
    if (!trimmed) {
      setErrorMsg("Role name cannot be empty.");
      return;
    }

    setSavingEdit(true);
    try {
      const res = await axios.put(
        `/roles/${roleId}`,
        { name: trimmed, type: editType },
        authConfig
      );
      if (res.data?.data && onRoleUpsert) {
        onRoleUpsert(res.data.data);
      }
      await fetchRoles();
      cancelEdit();
      showSuccess(`Role "${trimmed}" updated.`);
    } catch (err) {
      console.error("Failed to update role:", err);
      setErrorMsg(err.response?.data?.message || "Failed to update role.");
    } finally {
      setSavingEdit(false);
    }
  };

  const safeRoles = Array.isArray(roles) ? roles : [];
  const managers = safeRoles.filter((r) => r.type === "Manager");
  const employees = safeRoles.filter((r) => r.type !== "Manager");

  return (
    <div className="space-y-6">
      {/* Create Block */}
      <form
        onSubmit={handleCreate}
        className="bg-slate-50/80 p-5 rounded-2xl border border-slate-200/80"
      >
        <h3 className="font-bold text-slate-800 text-sm mb-3 flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-blue-50 text-[#018ffc] flex items-center justify-center">
            <Shield className="w-4 h-4" />
          </div>
          Add New Organizational Role
        </h3>
        <div className="flex flex-wrap sm:flex-nowrap gap-2.5">
          <input
            type="text"
            value={newRoleName}
            onChange={(e) => {
              setNewRoleName(e.target.value);
              if (errorMsg) setErrorMsg("");
            }}
            placeholder="Role Name (e.g. Technical Team Lead)"
            className="flex-1 border border-slate-200 rounded-xl px-3.5 py-2 text-xs outline-none focus:border-[#018ffc] focus:ring-2 focus:ring-[#018ffc]/20 bg-white shadow-xs"
          />
          <select
            value={newRoleType}
            onChange={(e) => setNewRoleType(e.target.value)}
            className="border border-slate-200 rounded-xl px-3.5 py-2 text-xs outline-none bg-white font-medium text-slate-700 shadow-xs"
          >
            <option value="Employee">Employee</option>
            <option value="Manager">Manager</option>
          </select>
          <button
            type="submit"
            disabled={creating}
            className="bg-gradient-to-r from-[#018ffc] to-[#0066cc] text-white px-5 py-2 rounded-xl text-xs font-semibold hover:shadow-lg hover:shadow-blue-500/25 disabled:opacity-50 transition active:scale-95 shadow-xs cursor-pointer"
          >
            {creating ? "Adding..." : "+ Add Role"}
          </button>
        </div>

        {errorMsg && (
          <div className="mt-3 p-2.5 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2 text-xs text-red-700">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
            <span>{errorMsg}</span>
          </div>
        )}
        {successMsg && (
          <div className="mt-3 p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2 text-xs text-emerald-700">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            <span>{successMsg}</span>
          </div>
        )}
      </form>

      {/* Tables Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <RoleTable
          title="Executive & Managerial Roles"
          data={managers}
          colorClass="text-blue-900 bg-sky-50/60"
          editingId={editingId}
          editName={editName}
          setEditName={setEditName}
          editType={editType}
          setEditType={setEditType}
          savingEdit={savingEdit}
          onStartEdit={startEdit}
          onCancelEdit={cancelEdit}
          onSaveEdit={handleSaveEdit}
          onRequestDelete={setRoleToDelete}
        />
        <RoleTable
          title="Staff & Employee Roles"
          data={employees}
          colorClass="text-slate-800 bg-slate-50"
          editingId={editingId}
          editName={editName}
          setEditName={setEditName}
          editType={editType}
          setEditType={setEditType}
          savingEdit={savingEdit}
          onStartEdit={startEdit}
          onCancelEdit={cancelEdit}
          onSaveEdit={handleSaveEdit}
          onRequestDelete={setRoleToDelete}
        />
      </div>

      {/* Delete Modal */}
      {roleToDelete && (
        <DeleteRoleModal
          role={roleToDelete}
          onClose={() => setRoleToDelete(null)}
          onDeleted={fetchRoles}
          token={token}
        />
      )}
    </div>
  );
};

export default ManageRoles;

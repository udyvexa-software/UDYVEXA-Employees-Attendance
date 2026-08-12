import React, { useState } from "react";
import axios from "../../../../axiosConfig";
import { Shield, Trash2 } from "lucide-react";
import DeleteRoleModal from "../../modals/DeleteRoleModal";

const ManageRoles = ({ roles, fetchRoles, token }) => {
  const [newRoleName, setNewRoleName] = useState("");
  const [newRoleType, setNewRoleType] = useState("Employee");
  const [creating, setCreating] = useState(false);
  const [roleToDelete, setRoleToDelete] = useState(null);

  const handleCreate = async () => {
    if (!newRoleName.trim()) return;
    setCreating(true);
    try {
      await axios.post(
        "/roles",
        { name: newRoleName, type: newRoleType },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setNewRoleName("");
      fetchRoles();
    } catch (err) {
      console.error(err);
      alert("Failed to create role");
    } finally {
      setCreating(false);
    }
  };

  const managers = roles.filter((r) => r.type === "Manager");
  const employees = roles.filter((r) => r.type === "Employee");

  const RoleTable = ({ title, data, colorClass }) => (
    <div className="bg-white border rounded-xl overflow-hidden shadow-sm flex-1">
      <div className={`p-4 font-semibold text-lg border-b ${colorClass}`}>
        {title}
      </div>
      <table className="w-full text-sm">
        <thead className="bg-slate-50 text-slate-600">
          <tr>
            <th className="p-3 text-left">Role Name</th>
            <th className="p-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          {data.map((role) => (
            <tr key={role._id} className="border-t hover:bg-slate-50">
              <td className="p-3 font-medium text-slate-800">{role.name}</td>
              <td className="p-3 text-right">
                <button
                  onClick={() => setRoleToDelete(role)}
                  className="p-1 text-red-500 hover:bg-red-50 rounded"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </td>
            </tr>
          ))}
          {data.length === 0 && (
            <tr>
              <td colSpan={2} className="p-6 text-center text-slate-500">
                No {title.toLowerCase()} roles defined.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Create Block */}
      <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
        <h3 className="font-semibold text-slate-700 mb-3 flex items-center gap-2">
          <Shield className="w-4 h-4" /> Add New Role
        </h3>
        <div className="flex gap-2">
          <input
            value={newRoleName}
            onChange={(e) => setNewRoleName(e.target.value)}
            placeholder="Role Name (e.g. Sales Manager)"
            className="flex-1 border rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 ring-indigo-100"
          />
          <select
            value={newRoleType}
            onChange={(e) => setNewRoleType(e.target.value)}
            className="border rounded-lg px-3 py-2 text-sm outline-none bg-white"
          >
            <option value="Employee">Employee</option>
            <option value="Manager">Manager</option>
          </select>
          <button
            onClick={handleCreate}
            disabled={creating}
            className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-50"
          >
            {creating ? "Adding..." : "Add"}
          </button>
        </div>
      </div>

      {/* Tables Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <RoleTable
          title="Managers"
          data={managers}
          colorClass="text-purple-700 bg-purple-50"
        />
        <RoleTable
          title="Employees"
          data={employees}
          colorClass="text-blue-700 bg-blue-50"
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

import React, { useEffect, useState, useMemo, useCallback } from "react";
import axios from "../../../axiosConfig";
import { motion, AnimatePresence } from "framer-motion";
import {
  Shield,
  Plus,
  Search,
  Trash2,
  Edit3,
  UserPlus,
  Lock,
  CheckCircle2,
  Star,
  Eye,
  EyeOff,
} from "lucide-react";
import EditAdminModal from "../modals/EditAdminModal";
import DeleteAdminModal from "../modals/DeleteAdminModal";
import confetti from "canvas-confetti";
import ManageRoles from "./roles/ManageRoles";
import RoleHierarchy from "./roles/RoleHierarchy";
import { getCache, setCache } from "../../../utils/apiCache";
import { TableSkeleton } from "../layout/SkeletonLoader";
import RefreshingIndicator from "../layout/RefreshingIndicator";

const permissionKeys = [
  "attendance",
  "exams",
  "studentLeads",
  "scholarships",
  "collaborations",
  "recruitments",
  "security",
  "mouUploads",
  "tasks",
  "academic-partners",
  "frp",
  "payroll",
  "student-onboarding",
];

const SecuritySection = ({ role, token }) => {
  const userKey = token || "global";
  const adminsCacheKey = `security:admins:${role}`;
  const rolesCacheKey = "security:roles";

  const cachedAdmins = getCache(adminsCacheKey, userKey);
  const cachedRoles = getCache(rolesCacheKey, userKey);

  const [activeTab, setActiveTab] = useState(role === "Supreme" ? "list" : "add");
  const [admins, setAdmins] = useState(() => cachedAdmins || []);
  const [loading, setLoading] = useState(!cachedAdmins);
  const [refreshing, setRefreshing] = useState(!!cachedAdmins);
  const [search, setSearch] = useState("");
  const [showSuccess, setShowSuccess] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [roles, setRoles] = useState(() => cachedRoles || []);

  const fetchRoles = useCallback(async () => {
    const cached = getCache(rolesCacheKey, userKey);
    if (cached) setRoles(cached);

    try {
      const res = await axios.get("/roles", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const dataList = res.data.data || [];
      setCache(rolesCacheKey, dataList, userKey);
      setRoles(dataList);
    } catch (err) {
      console.error("Failed to fetch roles", err);
    }
  }, [token, userKey]);

  const [newAdmin, setNewAdmin] = useState({
    name: "",
    role: "",
    email: "",
    password: "",
    permissions: Object.fromEntries(permissionKeys.map((k) => [k, false])),
  });
  const [isSupreme, setIsSupreme] = useState(false);

  const [editTarget, setEditTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const fetchAdmins = useCallback(async () => {
    if (role !== "Supreme") return;
    const cached = getCache(adminsCacheKey, userKey);
    if (!cached) setLoading(true);
    else setRefreshing(true);

    try {
      const res = await axios.get("/admin/all", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const dataList = res.data.data || [];
      setCache(adminsCacheKey, dataList, userKey);
      setAdmins(dataList);
    } catch (err) {
      console.error("❌ Failed to fetch admins:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [role, token, adminsCacheKey, userKey]);

  useEffect(() => {
    if (!role) return;
    fetchRoles(); // Fetch roles for dropdowns/management
    if (role === "Supreme") {
      setActiveTab("list");
      fetchAdmins();
    } else {
      setActiveTab("add");
    }
  }, [role, fetchAdmins, fetchRoles]);

  // Effect for the Supreme toggle
  useEffect(() => {
    if (isSupreme) {
      setNewAdmin((prev) => ({
        ...prev,
        role: "Supreme",
        permissions: Object.fromEntries(permissionKeys.map((k) => [k, true])),
      }));
    } else {
      setNewAdmin((prev) => ({
        ...prev,
        role: prev.role === "Supreme" ? "" : prev.role,
        permissions: Object.fromEntries(permissionKeys.map((k) => [k, false])),
      }));
    }
  }, [isSupreme]);

  const handlePermissionToggle = (key) => {
    if (isSupreme) return; // Don't allow toggle if supreme is on
    setNewAdmin((prev) => ({
      ...prev,
      permissions: { ...prev.permissions, [key]: !prev.permissions[key] },
    }));
  };

  const handleCreateAdmin = async () => {
    try {
      const { name, email, password, role, permissions } = newAdmin;
      const endpoint = isSupreme ? "/admin/create-supreme" : "/admin";
      const res = await axios.post(
        endpoint,
        { name, email, password, role, permissions },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setShowSuccess(true);
      confetti({ particleCount: 150, spread: 80, origin: { y: 0.7 } });

      // Reset form
      setIsSupreme(false);
      setNewAdmin({
        name: "",
        role: "",
        email: "",
        password: "",
        permissions: Object.fromEntries(permissionKeys.map((k) => [k, false])),
      });
    } catch (err) {
      console.error("❌ Create admin error:", err);
      alert("Error creating admin. Please check inputs or try again.");
    }
  };

  const filteredAdmins = useMemo(() => {
    const q = search.toLowerCase().trim();
    return admins.filter(
      (a) =>
        a.name.toLowerCase().includes(q) ||
        a.email.toLowerCase().includes(q) ||
        a.role.toLowerCase().includes(q)
    );
  }, [search, admins]);

  return (
    <motion.div
      className="p-4 md:p-6 bg-white rounded-2xl shadow-sm border"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <div className="flex gap-4 mb-6 border-b border-slate-200 pb-3">
        <button
          className={`px-4 py-2 rounded-lg font-medium transition text-sm flex items-center gap-2 ${
            activeTab === "add"
              ? "bg-indigo-600 text-white shadow"
              : "text-slate-600 hover:bg-slate-100"
          }`}
          onClick={() => setActiveTab("add")}
        >
          <UserPlus className="w-4 h-4" /> Add New User
        </button>
        {role === "Supreme" && (
          <>
            <button
              className={`px-4 py-2 rounded-lg font-medium transition text-sm flex items-center gap-2 ${
                activeTab === "list"
                  ? "bg-indigo-600 text-white shadow"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
              onClick={() => {
                setActiveTab("list");
                fetchAdmins();
              }}
            >
              <Lock className="w-4 h-4" /> Manage Users
            </button>
            <button
              className={`px-4 py-2 rounded-lg font-medium transition text-sm flex items-center gap-2 ${
                activeTab === "roles"
                  ? "bg-indigo-600 text-white shadow"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
              onClick={() => setActiveTab("roles")}
            >
              <Shield className="w-4 h-4" /> Manage Roles
            </button>
            <button
              className={`px-4 py-2 rounded-lg font-medium transition text-sm flex items-center gap-2 ${
                activeTab === "hierarchy"
                  ? "bg-indigo-600 text-white shadow"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
              onClick={() => setActiveTab("hierarchy")}
            >
              <Shield className="w-4 h-4" /> Manage Leaders
            </button>
          </>
        )}
      </div>

      <AnimatePresence mode="wait">
        {activeTab === "add" ? (
          <motion.div
            key="add"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className="max-w-3xl mx-auto">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <input
                  type="text"
                  placeholder="Full Name"
                  className="border rounded-lg px-4 py-2 bg-slate-50"
                  value={newAdmin.name}
                  onChange={(e) =>
                    setNewAdmin({ ...newAdmin, name: e.target.value })
                  }
                />
                <input
                  type="email"
                  placeholder="Email"
                  className="border rounded-lg px-4 py-2 bg-slate-50"
                  value={newAdmin.email}
                  onChange={(e) =>
                    setNewAdmin({ ...newAdmin, email: e.target.value })
                  }
                />
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder="Password"
                    className="border rounded-lg px-4 py-2 bg-slate-50 w-full pr-10"
                    value={newAdmin.password}
                    onChange={(e) =>
                      setNewAdmin({ ...newAdmin, password: e.target.value })
                    }
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                
                <select
                  className="border rounded-lg px-4 py-2 bg-slate-50 outline-none"
                  value={newAdmin.role}
                  onChange={(e) =>
                    setNewAdmin({ ...newAdmin, role: e.target.value })
                  }
                  disabled={isSupreme}
                >
                  <option value="">Select Role</option>
                  {roles.map((r) => (
                    <option key={r._id} value={r.name}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="bg-slate-100 border border-slate-200 rounded-xl p-4 mb-6">
                <div className="flex items-center justify-between">
                  <div className="font-semibold text-slate-800 flex items-center gap-2">
                    <Star className="w-5 h-5 text-yellow-500" />
                    Supreme Admin Access
                  </div>
                  <motion.button
                    onClick={() => setIsSupreme(!isSupreme)}
                    className={`w-14 h-7 rounded-full relative transition ${
                      isSupreme ? "bg-indigo-600" : "bg-slate-300"
                    }`}
                  >
                    <motion.div
                      layout
                      className="absolute top-1 left-1 w-5 h-5 bg-white rounded-full shadow"
                      animate={{ x: isSupreme ? 28 : 0 }}
                      transition={{
                        type: "spring",
                        stiffness: 500,
                        damping: 20,
                      }}
                    />
                  </motion.button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm border border-slate-200 rounded-xl">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="py-2 px-3 text-left font-semibold">
                        Module
                      </th>
                      <th className="py-2 px-3 text-center font-semibold">
                        Access
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {permissionKeys.map((key) => (
                      <tr
                        key={key}
                        className={`border-t transition ${
                          isSupreme
                            ? "bg-slate-50 opacity-60"
                            : "hover:bg-slate-50"
                        }`}
                      >
                        <td className="py-2 px-3 capitalize font-medium text-slate-700">
                          {key}
                        </td>
                        <td className="py-2 px-3 text-center">
                          <motion.button
                            onClick={() => handlePermissionToggle(key)}
                            disabled={isSupreme}
                            className={`w-14 h-7 rounded-full relative transition ${
                              newAdmin.permissions[key]
                                ? "bg-indigo-600"
                                : "bg-slate-300"
                            } ${isSupreme ? "cursor-not-allowed" : ""}`}
                          >
                            <motion.div
                              layout
                              className="absolute top-1 left-1 w-5 h-5 bg-white rounded-full shadow"
                              animate={{
                                x: newAdmin.permissions[key] ? 28 : 0,
                              }}
                              transition={{
                                type: "spring",
                                stiffness: 500,
                                damping: 20,
                              }}
                            />
                          </motion.button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mt-6 text-center">
                <button
                  onClick={handleCreateAdmin}
                  className="px-8 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition font-semibold flex items-center gap-2 mx-auto"
                >
                  <Plus className="w-5 h-5" /> Create User
                </button>
              </div>
            </div>
          </motion.div>
        ) : activeTab === "roles" ? (
          <motion.div
            key="roles"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <ManageRoles roles={roles} fetchRoles={fetchRoles} token={token} />
          </motion.div>
        ) : activeTab === "hierarchy" ? (
          <motion.div
            key="hierarchy"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <RoleHierarchy roles={roles} fetchRoles={fetchRoles} token={token} />
          </motion.div>
        ) : (
          <motion.div
            key="list"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className="flex justify-end items-center mb-4">
              <div className="flex items-center border rounded-lg px-3 py-2 w-full md:w-1/3 bg-white">
                <Search className="w-5 h-5 text-slate-400 mr-2" />
                <input
                  type="text"
                  placeholder="Search by name, email, or role..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="outline-none bg-transparent w-full"
                />
              </div>
            </div>
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="py-3 px-4 text-left font-semibold">Name</th>
                    <th className="py-3 px-4 text-left font-semibold">Role</th>
                    <th className="py-3 px-4 text-left font-semibold">Email</th>
                    <th className="py-3 px-4 text-center font-semibold">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    Array.from({ length: 4 }).map((_, i) => (
                      <tr key={i} className="border-t border-slate-100 animate-pulse">
                        <td className="py-3 px-4"><div className="h-4 bg-slate-200 rounded w-24"></div></td>
                        <td className="py-3 px-4"><div className="h-4 bg-slate-200 rounded w-16"></div></td>
                        <td className="py-3 px-4"><div className="h-4 bg-slate-200 rounded w-36"></div></td>
                        <td className="py-3 px-4 text-center"><div className="h-6 bg-slate-200 rounded w-12 mx-auto"></div></td>
                      </tr>
                    ))
                  ) : (
                    filteredAdmins.map((admin) => (
                      <tr
                        key={admin._id}
                        className="border-t border-slate-100 hover:bg-slate-50 transition"
                      >
                        <td className="py-3 px-4 font-medium text-slate-800">
                          {admin.name}
                        </td>
                        <td className="py-3 px-4">{admin.role}</td>
                        <td className="py-3 px-4 text-slate-500">
                          {admin.email}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <div className="inline-flex justify-center gap-2">
                            <button
                              onClick={() => setEditTarget(admin)}
                              className="p-2 rounded-md hover:bg-blue-100 text-blue-600 transition"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setDeleteTarget(admin)}
                              className="p-2 rounded-md hover:bg-red-100 text-red-600 transition"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {editTarget && (
        <EditAdminModal
          admin={editTarget}
          onClose={() => setEditTarget(null)}
          onUpdated={fetchAdmins}
          token={token}
          roles={roles}
          permissionKeys={permissionKeys}
        />
      )}
      {deleteTarget && (
        <DeleteAdminModal
          admin={deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onDeleted={fetchAdmins}
          token={token}
        />
      )}

      <AnimatePresence>
        {showSuccess && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 flex items-center justify-center bg-black/40 backdrop-blur-sm z-50"
          >
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              className="bg-white rounded-2xl p-8 text-center shadow-2xl max-w-sm"
            >
              <CheckCircle2 className="text-green-500 w-14 h-14 mx-auto mb-3" />
              <h3 className="text-xl font-semibold text-indigo-700 mb-2">
                Admin Created Successfully!
              </h3>
              <p className="text-slate-600 mb-6">
                The new admin has been added to the system.
              </p>
              <button
                onClick={() => {
                  setShowSuccess(false);
                  setActiveTab("list");
                  fetchAdmins();
                }}
                className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition"
              >
                Continue
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default SecuritySection;

import React, { useEffect, useState, useMemo, useCallback } from "react";
import axios from "../../../axiosConfig";
import { supabase } from "../../../supabaseClient";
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
  AlertCircle,
  Users,
} from "lucide-react";
import EditAdminModal from "../modals/EditAdminModal";
import DeleteAdminModal from "../modals/DeleteAdminModal";
import TeamMemberSelector from "../modals/TeamMemberSelector";
import confetti from "canvas-confetti";
import ManageRoles from "./roles/ManageRoles";
import RoleHierarchy from "./roles/RoleHierarchy";
import { getCache, setCache } from "../../../utils/apiCache";

const permissionKeys = [
  "attendance",
  "leave-management",
  "tasks",
  "payroll",
  "recruitments",
  "placed-employees",
  "collaborations",
  "security",
  "mouUploads",
];

const formatPermissionLabel = (key) => {
  if (key === "mouUploads") return "MOU Uploads";
  if (key === "leave-management") return "Leave Management";
  if (key === "placed-employees") return "Employees";
  return key
    .replace(/([A-Z])/g, " $1")
    .replace(/-/g, " ")
    .trim();
};

const upsertRecord = (list, record) => {
  if (!record) return list;
  const recordId = String(record._id || record.id);
  const exists = list.some((item) => String(item._id || item.id) === recordId);
  if (exists) {
    return list.map((item) =>
      String(item._id || item.id) === recordId ? record : item
    );
  }
  return [...list, record];
};

const removeRecord = (list, id) => {
  const targetId = String(id);
  return list.filter((item) => String(item._id || item.id) !== targetId);
};

const SecuritySection = ({ role, token, admin }) => {
  const userKey = admin?._id || admin?.id || token || "global";
  const adminsCacheKey = `security:admins:${role}`;
  const rolesCacheKey = "security:roles";

  const authConfig = useMemo(
    () => (token ? { headers: { Authorization: `Bearer ${token}` } } : undefined),
    [token]
  );

  const cachedAdmins = getCache(adminsCacheKey, userKey);
  const cachedRoles = getCache(rolesCacheKey, userKey);

  const [activeTab, setActiveTab] = useState(role === "Supreme" ? "list" : "add");
  const [admins, setAdmins] = useState(() => cachedAdmins || []);
  const [loading, setLoading] = useState(!cachedAdmins);
  const [search, setSearch] = useState("");
  const [showSuccess, setShowSuccess] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [roles, setRoles] = useState(() => cachedRoles || []);
  const [creatingAdmin, setCreatingAdmin] = useState(false);
  const [createError, setCreateError] = useState("");

  const handleRoleUpsert = useCallback(
    (roleRecord) => {
      if (!roleRecord) return;
      setRoles((prev) => {
        const updated = upsertRecord(prev, roleRecord);
        setCache(rolesCacheKey, updated, userKey);
        return updated;
      });
    },
    [userKey]
  );

  const fetchRoles = useCallback(async () => {
    const cached = getCache(rolesCacheKey, userKey);
    if (cached) setRoles(cached);

    try {
      const res = await axios.get("/roles", authConfig);
      const dataList = res.data.data || [];
      setCache(rolesCacheKey, dataList, userKey);
      setRoles(dataList);
    } catch (err) {
      console.error("Failed to fetch roles", err);
    }
  }, [authConfig, userKey]);

  const [newAdmin, setNewAdmin] = useState({
    name: "",
    role: "",
    email: "",
    password: "",
    employeeId: "",
    doj: "",
    hybridEnabled: false,
    isTeamLead: false,
    teamMemberIds: [],
    permissions: Object.fromEntries(permissionKeys.map((k) => [k, false])),
  });
  const [isSupreme, setIsSupreme] = useState(false);

  const [editTarget, setEditTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const fetchAdmins = useCallback(async () => {
    if (role !== "Supreme") return;
    const cached = getCache(adminsCacheKey, userKey);
    if (!cached) setLoading(true);

    try {
      const res = await axios.get("/admin/all", authConfig);
      const dataList = res.data.data || [];
      setCache(adminsCacheKey, dataList, userKey);
      setAdmins(dataList);
    } catch (err) {
      console.error("❌ Failed to fetch admins:", err);
    } finally {
      setLoading(false);
    }
  }, [role, authConfig, adminsCacheKey, userKey]);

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

  // Real-time Supabase synchronization for Roles & Admins
  useEffect(() => {
    if (!role) return;

    const channel = supabase.channel("security-realtime", {
      config: { broadcast: { self: true } },
    });

    channel
      .on("broadcast", { event: "ROLE_EVENT" }, (payload) => {
        const data = payload.payload || payload || {};
        const { type, record, id } = data;
        setRoles((prev) => {
          let updated = prev;
          if (type === "ROLE_DELETED" && id) {
            updated = removeRecord(prev, id);
          } else if (record) {
            updated = upsertRecord(prev, record);
          }
          setCache(rolesCacheKey, updated, userKey);
          return updated;
        });
      })
      .on("broadcast", { event: "ADMIN_EVENT" }, (payload) => {
        if (role !== "Supreme") return;
        const data = payload.payload || payload || {};
        const { type, record, id } = data;
        setAdmins((prev) => {
          let updated = prev;
          if (type === "ADMIN_DELETED" && id) {
            updated = removeRecord(prev, id);
          } else if (record) {
            updated = upsertRecord(prev, record);
          }
          setCache(adminsCacheKey, updated, userKey);
          return updated;
        });
      })
      .subscribe();

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        fetchRoles();
        if (role === "Supreme") fetchAdmins();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      supabase.removeChannel(channel);
    };
  }, [role, userKey, adminsCacheKey, fetchRoles, fetchAdmins]);

  // Effect for the Supreme toggle
  useEffect(() => {
    if (isSupreme) {
      setNewAdmin((prev) => ({
        ...prev,
        role: "Supreme",
        isTeamLead: false,
        teamMemberIds: [],
        permissions: Object.fromEntries(permissionKeys.map((k) => [k, true])),
      }));
    } else {
      setNewAdmin((prev) => {
        const wasSupreme = prev.role === "Supreme";
        return {
          ...prev,
          role: wasSupreme ? "" : prev.role,
          permissions: wasSupreme
            ? Object.fromEntries(permissionKeys.map((k) => [k, false]))
            : prev.permissions,
        };
      });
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
    setCreateError("");
    const trimmedName = newAdmin.name.trim();
    const trimmedEmail = newAdmin.email.trim();
    const selectedRole = isSupreme ? "Supreme" : newAdmin.role;

    if (!trimmedName || !trimmedEmail || !newAdmin.password) {
      setCreateError("Please fill in full name, email address, and password.");
      return;
    }

    if (!isSupreme && !selectedRole) {
      setCreateError("Please select an organizational role (create one in Manage Roles if needed).");
      return;
    }

    setCreatingAdmin(true);
    try {
      const endpoint = isSupreme ? "/admin/create-supreme" : "/admin";
      await axios.post(
        endpoint,
        {
          name: trimmedName,
          email: trimmedEmail,
          password: newAdmin.password,
          role: selectedRole,
          employeeId: newAdmin.employeeId.trim().toUpperCase(),
          doj: newAdmin.doj,
          hybridEnabled: Boolean(newAdmin.hybridEnabled),
          isTeamLead: !isSupreme && Boolean(newAdmin.isTeamLead),
          teamMemberIds: !isSupreme && newAdmin.isTeamLead ? newAdmin.teamMemberIds : [],
          permissions: newAdmin.permissions,
        },
        authConfig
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
        employeeId: "",
        doj: "",
        hybridEnabled: false,
        isTeamLead: false,
        teamMemberIds: [],
        permissions: Object.fromEntries(permissionKeys.map((k) => [k, false])),
      });
      await fetchAdmins();
    } catch (err) {
      console.error("❌ Create admin error:", err);
      setCreateError(
        err.response?.data?.message ||
          "Error creating administrator. Please check inputs or try again."
      );
    } finally {
      setCreatingAdmin(false);
    }
  };

  const filteredAdmins = useMemo(() => {
    const q = search.toLowerCase().trim();
    return admins.filter(
      (a) =>
        (a.name || "").toLowerCase().includes(q) ||
        (a.email || "").toLowerCase().includes(q) ||
        (a.role || "").toLowerCase().includes(q) ||
        (a.employeeId || "").toLowerCase().includes(q)
    );
  }, [search, admins]);

  return (
    <motion.div
      className="space-y-6"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      {/* Hero Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#02122c] via-[#012356] to-[#003882] p-6 md:p-8 text-white shadow-xl shadow-blue-950/20">
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-80 h-80 rounded-full bg-blue-500/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 right-1/4 w-60 h-60 rounded-full bg-cyan-400/10 blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#018ffc] to-[#004bb0] flex items-center justify-center shadow-lg shadow-blue-500/30 shrink-0">
              <Shield className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
                System Security & Access Controls
              </h1>
              <p className="text-blue-200/90 text-sm mt-0.5">
                Role-based access permissions, administrative credentials, and organization leadership hierarchy
              </p>
            </div>
          </div>
          <div className="hidden lg:block text-right">
            <span className="text-xs uppercase tracking-wider font-semibold text-blue-300/80">RBAC Governance</span>
            <p className="text-sm font-medium text-white/90">UDYVEXA Technologies</p>
          </div>
        </div>
      </div>

      {/* Pill Navigation Bar */}
      <div className="bg-white/90 backdrop-blur-md rounded-2xl p-2.5 shadow-xs border border-slate-200/80 flex items-center gap-2 overflow-x-auto">
        <button
          className={`px-4 py-2.5 rounded-xl font-semibold transition text-xs flex items-center gap-2 shrink-0 ${
            activeTab === "add"
              ? "bg-[#018ffc] text-white shadow-md shadow-blue-500/25"
              : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          }`}
          onClick={() => setActiveTab("add")}
        >
          <UserPlus className="w-4 h-4" /> Add New User
        </button>
        {role === "Supreme" && (
          <>
            <button
              className={`px-4 py-2.5 rounded-xl font-semibold transition text-xs flex items-center gap-2 shrink-0 ${
                activeTab === "list"
                  ? "bg-[#018ffc] text-white shadow-md shadow-blue-500/25"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
              onClick={() => {
                setActiveTab("list");
                fetchAdmins();
              }}
            >
              <Lock className="w-4 h-4" /> Manage Users
            </button>
            <button
              className={`px-4 py-2.5 rounded-xl font-semibold transition text-xs flex items-center gap-2 shrink-0 ${
                activeTab === "roles"
                  ? "bg-[#018ffc] text-white shadow-md shadow-blue-500/25"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
              onClick={() => setActiveTab("roles")}
            >
              <Shield className="w-4 h-4" /> Manage Roles
            </button>
            <button
              className={`px-4 py-2.5 rounded-xl font-semibold transition text-xs flex items-center gap-2 shrink-0 ${
                activeTab === "hierarchy"
                  ? "bg-[#018ffc] text-white shadow-md shadow-blue-500/25"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
              onClick={() => setActiveTab("hierarchy")}
            >
              <Shield className="w-4 h-4" /> Manage Leaders
            </button>
          </>
        )}
      </div>

      <div className="p-4 md:p-6 bg-white rounded-3xl shadow-xs border border-slate-200/80">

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
                    <option key={r._id || r.id} value={r.name}>
                      {r.name}
                    </option>
                  ))}
                </select>

                <input
                  id="new-user-employee-id"
                  type="text"
                  aria-label="Employee ID"
                  placeholder="Employee ID (e.g. UV-260021)"
                  className="border rounded-lg px-4 py-2 bg-slate-50 w-full uppercase placeholder:normal-case"
                  value={newAdmin.employeeId}
                  onChange={(e) =>
                    setNewAdmin({
                      ...newAdmin,
                      employeeId: e.target.value.toUpperCase(),
                    })
                  }
                />

                <input
                  id="new-user-doj"
                  type="date"
                  aria-label="Date of Joining"
                  title="Date of Joining"
                  className="border rounded-lg px-4 py-2 bg-slate-50 w-full"
                  value={newAdmin.doj}
                  onChange={(e) =>
                    setNewAdmin({ ...newAdmin, doj: e.target.value })
                  }
                />
              </div>

              <div className="bg-slate-100/70 border border-slate-200 rounded-2xl p-4 mb-6">
                <div className="flex items-center justify-between">
                  <div className="font-semibold text-slate-800 flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center text-amber-600">
                      <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-800">Supreme Admin Access</p>
                      <p className="text-xs text-slate-500">Grants unconditional full-system authority across all modules</p>
                    </div>
                  </div>
                  <motion.button
                    type="button"
                    onClick={() => setIsSupreme(!isSupreme)}
                    className={`w-14 h-7 rounded-full relative transition ${
                      isSupreme ? "bg-[#018ffc]" : "bg-slate-300"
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

              <div className="bg-sky-50/70 border border-sky-200/80 rounded-2xl p-4 mb-6">
                <div className="flex items-center justify-between gap-4">
                  <div className="font-semibold text-slate-800 flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-[#EAF3FF] flex items-center justify-center text-[#018ffc] border border-sky-200/70">
                      <Shield className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-800">Hybrid Work Mode Access</p>
                      <p className="text-xs text-slate-500">
                        Allows this employee to choose Work from Office or Work from Home daily before Punch IN
                      </p>
                    </div>
                  </div>
                  <motion.button
                    type="button"
                    aria-label="Toggle Hybrid Work Mode Access"
                    onClick={() =>
                      setNewAdmin((prev) => ({
                        ...prev,
                        hybridEnabled: !prev.hybridEnabled,
                      }))
                    }
                    className={`w-14 h-7 rounded-full relative transition shrink-0 cursor-pointer ${
                      newAdmin.hybridEnabled ? "bg-[#018ffc]" : "bg-slate-300"
                    }`}
                  >
                    <motion.div
                      layout
                      className="absolute top-1 left-1 w-5 h-5 bg-white rounded-full shadow"
                      animate={{ x: newAdmin.hybridEnabled ? 28 : 0 }}
                      transition={{
                        type: "spring",
                        stiffness: 500,
                        damping: 20,
                      }}
                    />
                  </motion.button>
                </div>
              </div>

              {!isSupreme && (
                <div className="bg-indigo-50/60 border border-indigo-200/80 rounded-2xl p-4 mb-6 space-y-4">
                  <div className="flex items-center justify-between gap-4">
                    <div className="font-semibold text-slate-800 flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-indigo-100 flex items-center justify-center text-indigo-600 border border-indigo-200/70">
                        <Users className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-800">
                          Team Lead (Tasks &amp; Standup Assigner)
                        </p>
                        <p className="text-xs text-slate-500">
                          Lets this user assign tasks and review/export standups for their assigned candidates only
                        </p>
                      </div>
                    </div>
                    <motion.button
                      type="button"
                      aria-label="Toggle Team Lead Access"
                      onClick={() =>
                        setNewAdmin((prev) => {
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
                      className={`w-14 h-7 rounded-full relative transition shrink-0 cursor-pointer ${
                        newAdmin.isTeamLead ? "bg-indigo-600" : "bg-slate-300"
                      }`}
                    >
                      <motion.div
                        layout
                        className="absolute top-1 left-1 w-5 h-5 bg-white rounded-full shadow"
                        animate={{ x: newAdmin.isTeamLead ? 28 : 0 }}
                        transition={{
                          type: "spring",
                          stiffness: 500,
                          damping: 20,
                        }}
                      />
                    </motion.button>
                  </div>

                  {newAdmin.isTeamLead && (
                    <div className="pt-3 border-t border-indigo-200/70 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 bg-white/80 rounded-xl px-3 py-2 border border-indigo-100">
                        <span className="text-[11px] text-slate-600">
                          Quick preset to restrict this TL to only the Tasks &amp; Standup section:
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setNewAdmin((prev) => ({
                              ...prev,
                              permissions: Object.fromEntries(
                                permissionKeys.map((k) => [k, k === "tasks"])
                              ),
                            }))
                          }
                          className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-semibold transition cursor-pointer shrink-0"
                        >
                          Tasks &amp; Standup Only
                        </button>
                      </div>
                      <TeamMemberSelector
                        candidates={admins}
                        selectedIds={newAdmin.teamMemberIds}
                        onChange={(ids) =>
                          setNewAdmin((prev) => ({ ...prev, teamMemberIds: ids }))
                        }
                      />
                    </div>
                  )}
                </div>
              )}

              <div className="overflow-x-auto border border-slate-200/80 rounded-2xl shadow-xs">
                <table className="w-full text-sm">
                  <thead className="bg-sky-50/70 text-slate-700 border-b border-sky-100">
                    <tr>
                      <th className="py-3 px-4 text-left font-bold text-xs uppercase tracking-wider">
                        Module Name
                      </th>
                      <th className="py-3 px-4 text-center font-bold text-xs uppercase tracking-wider">
                        Access Permission
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {permissionKeys.map((key) => (
                      <tr
                        key={key}
                        className={`border-t border-slate-100 transition ${
                          isSupreme
                            ? "bg-slate-50/50 opacity-60"
                            : "hover:bg-sky-50/30"
                        }`}
                      >
                        <td className="py-3 px-4 capitalize font-medium text-slate-800">
                          {formatPermissionLabel(key)}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <motion.button
                            type="button"
                            onClick={() => handlePermissionToggle(key)}
                            disabled={isSupreme}
                            className={`w-12 h-6 rounded-full relative transition ${
                              newAdmin.permissions[key]
                                ? "bg-[#018ffc]"
                                : "bg-slate-300"
                            } ${isSupreme ? "cursor-not-allowed" : ""}`}
                          >
                            <motion.div
                              layout
                              className="absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow"
                              animate={{
                                x: newAdmin.permissions[key] ? 24 : 0,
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

              {createError && (
                <div className="mt-5 p-3 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2 text-xs text-red-700">
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                  <span>{createError}</span>
                </div>
              )}

              {role !== "Supreme" && (
                <div className="mt-5 p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800">
                  Only a Supreme Admin can create or modify system administrators.
                </div>
              )}

              <div className="mt-8 text-center">
                <button
                  type="button"
                  disabled={creatingAdmin || role !== "Supreme"}
                  onClick={handleCreateAdmin}
                  className="px-8 py-3 bg-gradient-to-r from-[#018ffc] to-[#0066cc] text-white rounded-xl hover:shadow-lg hover:shadow-blue-500/25 transition-all font-semibold flex items-center gap-2 mx-auto active:scale-95 shadow-md disabled:opacity-50 cursor-pointer"
                >
                  <Plus className="w-5 h-5" />
                  {creatingAdmin ? "Creating..." : "Create Administrator"}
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
            <ManageRoles
              roles={roles}
              fetchRoles={fetchRoles}
              onRoleUpsert={handleRoleUpsert}
              token={token}
            />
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
            <div className="flex justify-end items-center mb-5">
              <div className="flex items-center border border-slate-200/80 rounded-full px-4 py-2.5 w-full md:w-80 bg-white shadow-xs focus-within:border-[#018ffc] focus-within:ring-2 focus-within:ring-[#018ffc]/20 transition-all">
                <Search className="w-4 h-4 text-slate-400 mr-2.5 shrink-0" />
                <input
                  type="text"
                  placeholder="Search by name, email, or role..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="outline-none bg-transparent w-full text-xs text-slate-700 placeholder:text-slate-400"
                />
              </div>
            </div>
            <div className="overflow-x-auto rounded-2xl border border-slate-200/80 bg-white shadow-xs">
              <table className="w-full text-sm">
                <thead className="bg-sky-50/70 text-slate-700 border-b border-sky-100">
                  <tr>
                    <th className="py-3.5 px-4 text-left font-bold text-xs uppercase tracking-wider">User Name</th>
                    <th className="py-3.5 px-4 text-left font-bold text-xs uppercase tracking-wider">Role & Position</th>
                    <th className="py-3.5 px-4 text-left font-bold text-xs uppercase tracking-wider">Email Address</th>
                    <th className="py-3.5 px-4 text-center font-bold text-xs uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    Array.from({ length: 4 }).map((_, i) => (
                      <tr key={i} className="animate-pulse">
                        <td className="py-3.5 px-4"><div className="h-4 bg-slate-200 rounded w-28"></div></td>
                        <td className="py-3.5 px-4"><div className="h-4 bg-slate-200 rounded w-20"></div></td>
                        <td className="py-3.5 px-4"><div className="h-4 bg-slate-200 rounded w-40"></div></td>
                        <td className="py-3.5 px-4 text-center"><div className="h-6 bg-slate-200 rounded-full w-14 mx-auto"></div></td>
                      </tr>
                    ))
                  ) : (
                    filteredAdmins.map((admin) => (
                      <tr
                        key={admin._id}
                        className="hover:bg-sky-50/30 transition-colors"
                      >
                        <td className="py-3.5 px-4 font-bold text-slate-800">
                          {admin.name}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-[#018ffc] border border-blue-100">
                              {admin.role}
                            </span>
                            {admin.hybridEnabled && (
                              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                                Hybrid
                              </span>
                            )}
                            {admin.isTeamLead && (
                              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200/80">
                                TL{Array.isArray(admin.teamMemberIds) ? ` · ${admin.teamMemberIds.length}` : ""}
                              </span>
                            )}
                            {admin.assignedTeamLead?.name && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 text-slate-600 border border-slate-200">
                                Reports to: {admin.assignedTeamLead.name}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-slate-600 font-medium text-xs">
                          {admin.email}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <div className="inline-flex justify-center gap-1.5">
                            <button
                              onClick={() => setEditTarget(admin)}
                              className="p-1.5 rounded-lg hover:bg-blue-50 text-[#018ffc] transition"
                              title="Edit Permissions"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setDeleteTarget(admin)}
                              className="p-1.5 rounded-lg hover:bg-red-50 text-red-500 transition"
                              title="Revoke Admin Access"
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
      </div>

      {editTarget && (
        <EditAdminModal
          admin={editTarget}
          allAdmins={admins}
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
              className="bg-white rounded-3xl p-8 text-center shadow-2xl max-w-sm border border-slate-100"
            >
              <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-500 flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-bold text-slate-800 mb-2">
                Administrator Created!
              </h3>
              <p className="text-slate-500 text-xs mb-6">
                The new user credentials and permission settings have been securely enrolled in the system.
              </p>
              <button
                onClick={() => {
                  setShowSuccess(false);
                  setActiveTab("list");
                  fetchAdmins();
                }}
                className="w-full py-2.5 bg-gradient-to-r from-[#018ffc] to-[#0066cc] text-white rounded-xl hover:shadow-lg hover:shadow-blue-500/25 transition font-semibold text-xs active:scale-95 shadow-md"
              >
                Continue to User Directory
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default SecuritySection;

import React, { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  UserPlus,
  Search,
  Edit,
  Trash2,
  AlertTriangle,
  X,
  Mail,
  CreditCard,
  IndianRupee,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import axios from "../../../axiosConfig";
import AddMemberModal from "./AddMemberModal";
import EditMemberModal from "./EditMemberModal";
import { getCache, setCache, invalidateCache } from "../../../utils/apiCache";
import { TableSkeleton } from "../layout/SkeletonLoader";
import RefreshingIndicator from "../layout/RefreshingIndicator";

const MembersTab = () => {
  const cacheKey = "payroll:members";
  const initialCache = getCache(cacheKey);
  const hasCache = !!initialCache;

  const [members, setMembers] = useState(() => initialCache || []);
  const [loading, setLoading] = useState(!hasCache);
  const [refreshing, setRefreshing] = useState(hasCache);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState(null);

  // Modal states
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const [deletingMember, setDeletingMember] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const showToast = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchMembers = async () => {
    const cached = getCache(cacheKey);
    if (!cached) setLoading(true);
    else setRefreshing(true);

    setError(null);
    try {
      const res = await axios.get("/payroll/members");
      const dataList = res.data || [];
      setCache(cacheKey, dataList);
      setMembers(dataList);
    } catch (err) {
      console.error("Error fetching payroll members:", err);
      const msg = err.response?.data?.message || "Failed to fetch payroll members.";
      setError(msg);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchMembers();
  }, []);

  const handleMemberAdded = () => {
    showToast("Payroll member added successfully!", "success");
    fetchMembers();
  };

  const handleMemberUpdated = () => {
    showToast("Payroll member updated successfully!", "success");
    fetchMembers();
  };

  const openEditModal = (member) => {
    setEditingMember(member);
    setIsEditModalOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!deletingMember) return;
    setIsDeleting(true);
    try {
      await axios.delete(`/payroll/members/${deletingMember._id || deletingMember.id}`);
      invalidateCache(cacheKey);
      showToast(
        `Payroll member "${deletingMember.name || deletingMember.email}" deleted successfully!`,
        "success"
      );
      setDeletingMember(null);
      await fetchMembers();
    } catch (err) {
      console.error("Error deleting payroll member:", err);
      const errMsg = err.response?.data?.message || "Failed to delete payroll member.";
      showToast(errMsg, "error");
    } finally {
      setIsDeleting(false);
    }
  };

  // Filter members by search query
  const filteredMembers = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return members;

    return members.filter((m) => {
      const name = (m.name || m.adminId?.name || "").toLowerCase();
      const email = (m.email || m.adminId?.email || "").toLowerCase();
      const code = (m.employeeCode || "").toLowerCase();
      const bank = (m.bank || "").toLowerCase();
      return name.includes(q) || email.includes(q) || code.includes(q) || bank.includes(q);
    });
  }, [members, search]);

  const formatCurrency = (val) => {
    const num = Number(val) || 0;
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(num);
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={`fixed top-5 right-5 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-lg text-white font-medium ${
              toast.type === "error" ? "bg-red-600" : "bg-emerald-600"
            }`}
          >
            {toast.type === "error" ? (
              <AlertCircle className="w-5 h-5" />
            ) : (
              <CheckCircle2 className="w-5 h-5" />
            )}
            <span>{toast.message}</span>
            <button onClick={() => setToast(null)} className="ml-2 hover:opacity-80">
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content Container */}
      <div className="bg-white p-4 sm:p-6 rounded-2xl shadow-md border border-slate-200/80 space-y-5">
        {/* Header Toolbar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <h2 className="text-lg sm:text-xl font-bold text-slate-800">Payroll Members</h2>
            <RefreshingIndicator refreshing={refreshing} />
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
            {/* Search Input */}
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search name, email, code..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 pr-3 py-2 border rounded-xl text-sm w-full bg-slate-50 focus:bg-white focus:ring-2 focus:ring-indigo-200 focus:border-indigo-500 outline-none transition-all"
              />
            </div>

            {/* Add Member Button */}
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="w-full sm:w-auto px-4 py-2 bg-indigo-600 text-white rounded-xl flex items-center justify-center gap-2 hover:bg-indigo-700 text-sm font-semibold transition shadow-xs"
            >
              <UserPlus className="w-4 h-4" /> Add Member
            </button>
          </div>
        </div>

        {/* Error State */}
        {error && !loading && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-center text-red-600 text-sm">
            <p className="font-semibold">{error}</p>
            <button
              onClick={fetchMembers}
              className="mt-2 px-3 py-1 bg-red-600 text-white text-xs font-semibold rounded-lg hover:bg-red-700 transition"
            >
              Retry
            </button>
          </div>
        )}

        {/* Members Content */}
        {!error && (
          <>
            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm text-left border-collapse min-w-[850px]">
                <thead className="bg-slate-50 text-slate-500 uppercase text-[11px] tracking-wider font-semibold border-b border-slate-200/80">
                  <tr>
                    <th className="py-3.5 px-4 border-b">STAFF MEMBER</th>
                    <th className="py-3.5 px-4 border-b">EMPLOYEE CODE</th>
                    <th className="py-3.5 px-4 border-b">BASIC SALARY</th>
                    <th className="py-3.5 px-4 border-b">BANK ACCOUNT</th>
                    <th className="py-3.5 px-4 border-b text-center">ACTIONS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading && members.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="p-6">
                        <TableSkeleton columns={5} rows={5} showHeader={false} />
                      </td>
                    </tr>
                  ) : filteredMembers.length > 0 ? (
                    filteredMembers.map((member) => {
                      const name = member.name || member.adminId?.name || "Staff Member";
                      const email = member.email || member.adminId?.email || "—";
                      const code = member.employeeCode || "N/A";
                      const salary = member.basicSalary || member.baseSalary || 0;
                      const bankInfo = member.bank
                        ? `${member.bank} (${member.accountNumber || "No Acc #"})`
                        : "Not Provided";

                      return (
                        <tr
                          key={member._id || member.id}
                          className="hover:bg-slate-50/70 transition-colors"
                        >
                          {/* STAFF MEMBER */}
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-700 font-bold flex items-center justify-center text-sm shrink-0 shadow-2xs">
                                {name.charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <p className="font-bold text-slate-800 text-sm leading-snug">
                                  {name}
                                </p>
                                <p className="text-slate-400 text-xs flex items-center gap-1 font-normal">
                                  <Mail className="w-3 h-3 text-slate-400" />
                                  {email}
                                </p>
                              </div>
                            </div>
                          </td>

                          {/* EMPLOYEE CODE */}
                          <td className="py-3.5 px-4">
                            <span className="inline-flex px-2.5 py-1 rounded-md text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200">
                              {code}
                            </span>
                          </td>

                          {/* BASIC SALARY */}
                          <td className="py-3.5 px-4">
                            <span className="font-bold text-slate-900 text-sm">
                              {formatCurrency(salary)}
                            </span>
                          </td>

                          {/* BANK ACCOUNT */}
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-1.5 text-xs text-slate-600">
                              <CreditCard className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span className="truncate max-w-[200px]">{bankInfo}</span>
                            </div>
                          </td>

                          {/* ACTIONS */}
                          <td className="py-3.5 px-4 text-center">
                            <div className="flex items-center justify-center gap-1">
                              <button
                                onClick={() => openEditModal(member)}
                                title="Edit Member"
                                className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
                              >
                                <Edit className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => setDeletingMember(member)}
                                title="Delete Member"
                                className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan="5" className="p-8 text-center text-slate-500 font-medium">
                        No payroll members found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards View */}
            <div className="block md:hidden space-y-3 pt-2">
              {loading && members.length === 0 ? (
                <TableSkeleton columns={1} rows={4} showHeader={false} />
              ) : filteredMembers.length > 0 ? (
                filteredMembers.map((member) => {
                  const name = member.name || member.adminId?.name || "Staff Member";
                  const email = member.email || member.adminId?.email || "—";
                  const code = member.employeeCode || "N/A";
                  const salary = member.basicSalary || member.baseSalary || 0;
                  const bankInfo = member.bank
                    ? `${member.bank} (${member.accountNumber || "No Acc #"})`
                    : "Not Provided";

                  return (
                    <div
                      key={member._id || member.id}
                      className="p-4 bg-slate-50/80 rounded-2xl border border-slate-200/80 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center text-sm shrink-0 border border-indigo-200">
                            {name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="font-bold text-slate-900 text-sm leading-tight">
                              {name}
                            </p>
                            <p className="text-xs text-slate-500">{email}</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            onClick={() => openEditModal(member)}
                            title="Edit Member"
                            className="p-1.5 text-slate-500 hover:text-indigo-600 bg-white border border-slate-200 rounded-lg shadow-2xs"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setDeletingMember(member)}
                            title="Delete Member"
                            className="p-1.5 text-slate-500 hover:text-red-600 bg-white border border-slate-200 rounded-lg shadow-2xs"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200/60 text-xs">
                        <div>
                          <span className="text-slate-400 font-medium block uppercase text-[10px]">
                            Code
                          </span>
                          <span className="font-semibold text-slate-800">{code}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 font-medium block uppercase text-[10px]">
                            Basic Salary
                          </span>
                          <span className="font-bold text-indigo-600">
                            {formatCurrency(salary)}
                          </span>
                        </div>
                        <div className="col-span-2">
                          <span className="text-slate-400 font-medium block uppercase text-[10px]">
                            Bank Account
                          </span>
                          <span className="font-medium text-slate-700 truncate block">
                            {bankInfo}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="p-6 text-center text-slate-500 font-medium text-sm">
                  No payroll members found.
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* Add & Edit Modals */}
      <AddMemberModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onMemberAdded={handleMemberAdded}
      />
      {editingMember && (
        <EditMemberModal
          isOpen={isEditModalOpen}
          onClose={() => setIsEditModalOpen(false)}
          onMemberUpdated={handleMemberUpdated}
          member={editingMember}
        />
      )}

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {deletingMember && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-md w-full overflow-hidden"
            >
              <div className="flex justify-between items-center px-6 py-4 border-b bg-red-50/60">
                <h3 className="font-bold text-red-700 text-lg flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-red-600 shrink-0" />
                  Confirm Delete Member
                </h3>
                <button
                  onClick={() => setDeletingMember(null)}
                  disabled={isDeleting}
                  className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-4 text-sm text-slate-700">
                <p>
                  Are you sure you want to remove{" "}
                  <span className="font-bold text-slate-900">
                    {deletingMember.name || deletingMember.adminId?.name || "this staff member"}
                  </span>{" "}
                  ({deletingMember.email || deletingMember.adminId?.email || "N/A"}) from payroll?
                </p>

                <div className="p-3 bg-amber-50 rounded-xl border border-amber-200/80 text-xs text-amber-800 space-y-1">
                  <p className="font-semibold">⚠️ Note:</p>
                  <p>
                    This will remove the employee from active payroll management. Any historical payslips already issued will be preserved.
                  </p>
                </div>
              </div>

              <div className="flex justify-end gap-3 px-6 py-4 border-t bg-slate-50">
                <button
                  type="button"
                  onClick={() => setDeletingMember(null)}
                  disabled={isDeleting}
                  className="px-4 py-2 text-sm font-semibold text-slate-700 bg-white border border-slate-300 rounded-xl hover:bg-slate-100 transition shadow-2xs"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleDeleteConfirm}
                  disabled={isDeleting}
                  className="px-4 py-2 text-sm font-semibold text-white bg-red-600 rounded-xl hover:bg-red-700 disabled:opacity-50 transition shadow-xs"
                >
                  {isDeleting ? "Deleting..." : "Delete Member"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default MembersTab;

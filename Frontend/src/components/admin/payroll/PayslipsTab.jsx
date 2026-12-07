import React, { useState, useEffect, useMemo, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Download,
  Plus,
  Search,
  IndianRupee,
  FileCheck2,
  Eye,
  EyeOff,
  Lock,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Loader2,
  RotateCcw,
  Send,
  Calendar,
  X,
} from "lucide-react";
import axios from "../../../axiosConfig";
import supabase from "../../../supabaseClient";
import GeneratePayslipModal from "./GeneratePayslipModal";
import PayslipPreviewModal from "./PayslipPreviewModal";
import { PayslipTemplate } from "./PayslipTemplate";
import { printComponent } from "../../../utils/print";
import { getCache, setCache, invalidateCache } from "../../../utils/apiCache";
import { TableSkeleton } from "../layout/SkeletonLoader";
import RefreshingIndicator from "../layout/RefreshingIndicator";
import {
  formatINR,
  formatMonthLabel,
  buildPayslipTemplateData,
} from "./payslipDownload";

const PERMISSION_FILTERS = [
  { id: "all", label: "All" },
  { id: "assigned", label: "Assigned" },
  { id: "disabled", label: "Disabled" },
];

const getInitials = (name) => {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "E";
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase();
};

const PayslipsTab = () => {
  const cacheKey = "payroll:payslips";
  const initialCache = getCache(cacheKey);
  const hasCache = !!initialCache;

  const [payslips, setPayslips] = useState(() => initialCache || []);
  const [loading, setLoading] = useState(!hasCache);
  const [refreshing, setRefreshing] = useState(hasCache);
  const [error, setError] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [monthFilter, setMonthFilter] = useState("all");
  const [permissionFilter, setPermissionFilter] = useState("all");
  const [updatingKey, setUpdatingKey] = useState(null);
  const [previewTarget, setPreviewTarget] = useState(null);
  const [toast, setToast] = useState(null);

  const channelRef = useRef(null);
  const fetchPayslipsRef = useRef(null);

  const showToast = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchPayslips = async () => {
    const cached = getCache(cacheKey);
    if (!cached) setLoading(true);
    else setRefreshing(true);
    setError("");

    try {
      const res = await axios.get("/payroll/payslips");
      const dataList = Array.isArray(res.data) ? res.data : [];
      setCache(cacheKey, dataList);
      setPayslips(dataList);
    } catch (err) {
      console.error("Error fetching payslips:", err);
      setError(err.response?.data?.message || "Failed to load payslips.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  fetchPayslipsRef.current = fetchPayslips;

  useEffect(() => {
    fetchPayslips();
  }, []);

  useEffect(() => {
    const channel = supabase.channel("payroll-realtime", {
      config: { broadcast: { self: false } },
    });
    channelRef.current = channel;

    channel
      .on("broadcast", { event: "PAYSLIP_PERMISSION_CHANGED" }, () => {
        invalidateCache(cacheKey);
        fetchPayslipsRef.current?.();
      })
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "payroll_members",
        },
        () => {
          invalidateCache(cacheKey);
          fetchPayslipsRef.current?.();
        }
      )
      .subscribe();

    return () => {
      channelRef.current = null;
      supabase.removeChannel(channel);
    };
  }, []);

  const broadcastPayrollChange = (payload = {}) => {
    channelRef.current?.send({
      type: "broadcast",
      event: "PAYSLIP_PERMISSION_CHANGED",
      payload,
    });
  };

  const handlePayslipGenerated = () => {
    invalidateCache(cacheKey);
    broadcastPayrollChange({ action: "generated" });
    showToast("Payslip generated. Assign it under Permissions to release to employee.", "success");
    fetchPayslips();
  };

  const handleOpenPreview = (payslip) => {
    const memberId = payslip.payrollMemberId?._id || payslip.payrollMemberId?.id;
    const payslipId = payslip._id || payslip.id;
    if (!memberId || !payslipId) return;
    setPreviewTarget({ memberId, payslipId });
  };

  const handleDownload = (payslip) => {
    printComponent(<PayslipTemplate {...buildPayslipTemplateData(payslip)} />);
  };

  const handleTogglePermission = async (payslip, nextAssigned) => {
    const memberId = payslip.payrollMemberId?._id || payslip.payrollMemberId?.id;
    const payslipId = payslip._id || payslip.id;
    if (!memberId || !payslipId) return;

    const rowKey = `${memberId}:${payslipId}`;
    if (updatingKey === rowKey) return;

    setUpdatingKey(rowKey);
    try {
      const res = await axios.patch(
        `/payroll/payslips/${memberId}/${payslipId}/permission`,
        { isAssigned: nextAssigned }
      );
      const updated = res.data || {};
      setPayslips((prev) => {
        const nextList = prev.map((item) => {
          const itemMemberId = item.payrollMemberId?._id || item.payrollMemberId?.id;
          const itemPayslipId = item._id || item.id;
          if (itemMemberId === memberId && itemPayslipId === payslipId) {
            return {
              ...item,
              isAssigned: updated.isAssigned ?? nextAssigned,
              assignedAt: updated.assignedAt ?? item.assignedAt,
              revokedAt: updated.revokedAt ?? item.revokedAt,
              assignedCount: updated.assignedCount ?? item.assignedCount,
            };
          }
          return item;
        });
        setCache(cacheKey, nextList);
        return nextList;
      });

      broadcastPayrollChange({ memberId, payslipId, isAssigned: nextAssigned });

      const empName =
        payslip.payrollMemberId?.adminId?.name ||
        payslip.payrollMemberId?.name ||
        "Employee";
      if (nextAssigned) {
        const wasReassigned = (Number(payslip.assignedCount) || 0) > 0;
        showToast(
          `${wasReassigned ? "Reassigned" : "Assigned"} ${formatMonthLabel(payslip.month)} payslip for ${empName}.`,
          "success"
        );
      } else {
        showToast(
          `Disabled employee access for ${empName}'s ${formatMonthLabel(payslip.month)} payslip.`,
          "success"
        );
      }
    } catch (err) {
      console.error("Error updating payslip permission:", err);
      showToast(
        err.response?.data?.message || "Failed to update payslip permission.",
        "error"
      );
    } finally {
      setUpdatingKey(null);
    }
  };

  const previewPayslip = useMemo(() => {
    if (!previewTarget) return null;
    return (
      payslips.find((item) => {
        const mId = item.payrollMemberId?._id || item.payrollMemberId?.id;
        const pId = item._id || item.id;
        return mId === previewTarget.memberId && pId === previewTarget.payslipId;
      }) || null
    );
  }, [payslips, previewTarget]);

  const previewUpdating = useMemo(() => {
    if (!previewTarget) return false;
    return updatingKey === `${previewTarget.memberId}:${previewTarget.payslipId}`;
  }, [previewTarget, updatingKey]);

  const uniqueMonths = useMemo(() => {
    const set = new Set(payslips.map((p) => p.month).filter(Boolean));
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [payslips]);

  const metrics = useMemo(() => {
    let totalNet = 0;
    let assignedCount = 0;
    let disabledCount = 0;

    for (const p of payslips) {
      totalNet += Number(p.summary?.net) || 0;
      if (p.isAssigned === true) assignedCount += 1;
      else disabledCount += 1;
    }

    return {
      totalNet,
      totalCount: payslips.length,
      assignedCount,
      disabledCount,
      latestCycle: uniqueMonths[0] ? formatMonthLabel(uniqueMonths[0]) : "—",
    };
  }, [payslips, uniqueMonths]);

  const filteredPayslips = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return payslips.filter((p) => {
      const name = (p.payrollMemberId?.adminId?.name || p.payrollMemberId?.name || "").toLowerCase();
      const email = (p.payrollMemberId?.adminId?.email || p.payrollMemberId?.email || "").toLowerCase();
      const code = (p.payrollMemberId?.employeeCode || "").toLowerCase();
      const month = (p.month || "").toLowerCase();

      const matchesSearch =
        !q || name.includes(q) || email.includes(q) || code.includes(q) || month.includes(q);
      const matchesMonth = monthFilter === "all" || p.month === monthFilter;
      const isAssigned = p.isAssigned === true;
      const matchesPermission =
        permissionFilter === "all" ||
        (permissionFilter === "assigned" && isAssigned) ||
        (permissionFilter === "disabled" && !isAssigned);

      return matchesSearch && matchesMonth && matchesPermission;
    });
  }, [payslips, searchQuery, monthFilter, permissionFilter]);

  return (
    <div className="space-y-5">
      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            className={`fixed top-5 right-5 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-xl text-white text-sm font-semibold ${
              toast.type === "error" ? "bg-rose-600" : "bg-slate-900 border border-slate-700"
            }`}
          >
            {toast.type === "error" ? (
              <AlertCircle className="w-4 h-4 text-rose-200 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            )}
            <span>{toast.message}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="ml-1 text-white/70 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Executive KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Total Net Disbursed
            </p>
            <p className="text-xl sm:text-2xl font-black text-slate-900 tabular-nums mt-1">
              {formatINR(metrics.totalNet)}
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-sky-50 border border-sky-100 text-[#018ffc] flex items-center justify-center shrink-0">
            <IndianRupee className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Payslips Generated
            </p>
            <p className="text-xl sm:text-2xl font-black text-slate-900 tabular-nums mt-1">
              {metrics.totalCount}
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
            <FileCheck2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Employee Visible
            </p>
            <p className="text-xl sm:text-2xl font-black text-emerald-600 tabular-nums mt-1">
              {metrics.assignedCount}
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
            <Eye className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Disabled / Unassigned
            </p>
            <p className="text-xl sm:text-2xl font-black text-amber-600 tabular-nums mt-1">
              {metrics.disabledCount}
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-amber-50 border border-amber-100 text-amber-600 flex items-center justify-center shrink-0">
            <Lock className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Main Payslips Ledger Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        {/* Command Toolbar */}
        <div className="p-4 sm:p-5 border-b border-slate-200/80 bg-slate-50/50 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight">
              Payslips Ledger
            </h2>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-200/70 text-slate-700 tabular-nums">
              {filteredPayslips.length} records
            </span>
            <RefreshingIndicator refreshing={refreshing} />
          </div>

          <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2.5">
            {/* Search */}
            <div className="relative min-w-[210px] flex-1 sm:flex-initial">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search employee, code, month..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-10 pl-9 pr-3 text-xs sm:text-sm bg-white border border-slate-200 rounded-xl focus:border-[#018ffc] focus:ring-4 focus:ring-[#018ffc]/10 outline-none transition-all"
              />
            </div>

            {/* Month Filter */}
            <div className="relative">
              <Calendar className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <select
                aria-label="Filter by month"
                value={monthFilter}
                onChange={(e) => setMonthFilter(e.target.value)}
                className="h-10 pl-8 pr-7 text-xs sm:text-sm font-medium bg-white border border-slate-200 rounded-xl text-slate-700 focus:border-[#018ffc] outline-none cursor-pointer"
              >
                <option value="all">All Cycles</option>
                {uniqueMonths.map((m) => (
                  <option key={m} value={m}>
                    {formatMonthLabel(m)}
                  </option>
                ))}
              </select>
            </div>

            {/* Permission Filter Segmented */}
            <div className="inline-flex p-1 bg-slate-100 rounded-xl border border-slate-200/80">
              {PERMISSION_FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setPermissionFilter(f.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    permissionFilter === f.id
                      ? "bg-white text-slate-900 shadow-2xs"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {/* Generate Payslip CTA */}
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="h-10 px-4 bg-gradient-to-r from-[#018ffc] to-[#005bb5] hover:brightness-110 text-white rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm shadow-sky-500/20 transition-all cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              Generate Payslip
            </button>
          </div>
        </div>

        {/* Error Banner */}
        {error && !loading && (
          <div className="m-5 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-center justify-between gap-3">
            <span>{error}</span>
            <button
              type="button"
              onClick={fetchPayslips}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Retry
            </button>
          </div>
        )}

        {/* Desktop Ledger Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[860px]">
            <thead>
              <tr className="bg-slate-50/90 border-b border-slate-200/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3.5 px-5">Employee</th>
                <th className="py-3.5 px-4">Pay Period</th>
                <th className="py-3.5 px-4">Gross / Deductions</th>
                <th className="py-3.5 px-4">Net Salary</th>
                <th className="py-3.5 px-4">Permissions</th>
                <th className="py-3.5 px-5 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading && payslips.length === 0 ? (
                <tr>
                  <td colSpan="6" className="p-6">
                    <TableSkeleton columns={6} rows={5} showHeader={false} />
                  </td>
                </tr>
              ) : filteredPayslips.length > 0 ? (
                filteredPayslips.map((payslip, idx) => {
                  const member = payslip.payrollMemberId || {};
                  const memberId = member._id || member.id;
                  const payslipId = payslip._id || payslip.id;
                  const rowKey = `${memberId || "m"}:${payslipId || idx}`;
                  const isUpdating = updatingKey === `${memberId}:${payslipId}`;

                  const empName = member?.adminId?.name || member?.name || "Employee";
                  const empCode = member?.employeeCode;
                  const empEmail = member?.adminId?.email || member?.email;
                  const isAssigned = payslip.isAssigned === true;
                  const wasPreviouslyAssigned = (Number(payslip.assignedCount) || 0) > 0;

                  const gross = Number(payslip.summary?.gross) || 0;
                  const deductions = Number(payslip.summary?.totalDeductions) || 0;
                  const net = Number(payslip.summary?.net) || 0;

                  return (
                    <tr
                      key={rowKey}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      {/* EMPLOYEE */}
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-slate-900 text-white font-bold text-xs flex items-center justify-center shrink-0">
                            {getInitials(empName)}
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 truncate max-w-[230px]">
                              {empName}
                            </p>
                            <p className="text-xs text-slate-400 truncate max-w-[230px]">
                              {empCode ? `${empCode} · ` : ""}
                              {empEmail || "—"}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* PAY PERIOD */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold bg-slate-100 text-slate-800 border border-slate-200/80">
                          {formatMonthLabel(payslip.month)}
                        </span>
                        <span className="block text-[11px] text-slate-400 mt-1 tabular-nums">
                          {payslip.payableDays ?? "—"} / {payslip.totalDays ?? "—"} days
                        </span>
                      </td>

                      {/* GROSS / DEDUCTIONS */}
                      <td className="py-3.5 px-4 whitespace-nowrap tabular-nums text-xs">
                        <div className="font-semibold text-emerald-700">
                          +{formatINR(gross)}
                        </div>
                        <div className="font-medium text-rose-600 mt-0.5">
                          -{formatINR(deductions)}
                        </div>
                      </td>

                      {/* NET SALARY */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="text-sm font-black text-slate-900 tabular-nums">
                          {formatINR(net)}
                        </span>
                      </td>

                      {/* PERMISSIONS */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleOpenPreview(payslip)}
                            title={
                              isAssigned
                                ? "Click to view live payslip"
                                : "Click to preview draft payslip"
                            }
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border transition-all cursor-pointer ${
                              isAssigned
                                ? "bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200 hover:border-emerald-300"
                                : "bg-slate-100 hover:bg-slate-200/80 text-slate-600 border-slate-200"
                            }`}
                          >
                            {isAssigned ? (
                              <>
                                <Eye className="w-3 h-3" /> Visible
                              </>
                            ) : (
                              <>
                                <EyeOff className="w-3 h-3" /> Disabled
                              </>
                            )}
                          </button>

                          {isAssigned ? (
                            <button
                              type="button"
                              disabled={isUpdating}
                              onClick={() => handleTogglePermission(payslip, false)}
                              title="Disable visibility on employee portal"
                              className="px-2.5 py-1 rounded-lg text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200/80 transition-colors inline-flex items-center gap-1 disabled:opacity-50 cursor-pointer"
                            >
                              {isUpdating ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                <Lock className="w-3 h-3" />
                              )}
                              Disable
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={isUpdating}
                              onClick={() => handleTogglePermission(payslip, true)}
                              title={
                                wasPreviouslyAssigned
                                  ? "Reassign visibility to employee portal"
                                  : "Assign payslip to employee portal"
                              }
                              className="px-2.5 py-1 rounded-lg text-xs font-bold text-white bg-[#018ffc] hover:bg-[#005bb5] transition-colors inline-flex items-center gap-1.5 shadow-2xs disabled:opacity-50 cursor-pointer"
                            >
                              {isUpdating ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : wasPreviouslyAssigned ? (
                                <RotateCcw className="w-3 h-3" />
                              ) : (
                                <Send className="w-3 h-3" />
                              )}
                              {wasPreviouslyAssigned ? "Reassign" : "Assign"}
                            </button>
                          )}
                        </div>
                      </td>

                      {/* ACTIONS (Symbol-only Download) */}
                      <td className="py-3.5 px-5 text-center whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleDownload(payslip)}
                          title="Download Payslip"
                          aria-label={`Download payslip for ${empName}`}
                          className="w-9 h-9 rounded-xl inline-flex items-center justify-center bg-slate-50 hover:bg-sky-50 text-slate-600 hover:text-[#005bb5] border border-slate-200 hover:border-sky-200 transition-all cursor-pointer"
                        >
                          <Download className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="6" className="py-12 text-center text-slate-500 text-sm">
                    No payslips match the current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile Cards View */}
        <div className="block md:hidden p-4 space-y-3">
          {loading && payslips.length === 0 ? (
            <TableSkeleton columns={1} rows={4} showHeader={false} />
          ) : filteredPayslips.length > 0 ? (
            filteredPayslips.map((payslip, idx) => {
              const member = payslip.payrollMemberId || {};
              const memberId = member._id || member.id;
              const payslipId = payslip._id || payslip.id;
              const rowKey = `${memberId || "m"}:${payslipId || idx}`;
              const isUpdating = updatingKey === `${memberId}:${payslipId}`;

              const empName = member?.adminId?.name || member?.name || "Employee";
              const isAssigned = payslip.isAssigned === true;
              const wasPreviouslyAssigned = (Number(payslip.assignedCount) || 0) > 0;
              const net = Number(payslip.summary?.net) || 0;

              return (
                <div
                  key={rowKey}
                  className="p-4 rounded-2xl border border-slate-200/80 bg-slate-50/70 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-slate-900 text-white font-bold text-xs flex items-center justify-center shrink-0">
                        {getInitials(empName)}
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-slate-900 text-sm truncate">
                          {empName}
                        </p>
                        <p className="text-xs text-slate-500">
                          {formatMonthLabel(payslip.month)} ·{" "}
                          <span className="font-bold text-slate-800 tabular-nums">
                            {formatINR(net)}
                          </span>
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDownload(payslip)}
                      title="Download Payslip"
                      aria-label={`Download payslip for ${empName}`}
                      className="w-9 h-9 rounded-xl inline-flex items-center justify-center bg-white text-slate-700 hover:text-[#005bb5] border border-slate-200 shrink-0 cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="pt-2.5 border-t border-slate-200/70 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => handleOpenPreview(payslip)}
                      title={
                        isAssigned
                          ? "Click to view live payslip"
                          : "Click to preview draft payslip"
                      }
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border transition-all cursor-pointer ${
                        isAssigned
                          ? "bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200"
                          : "bg-slate-100 hover:bg-slate-200/80 text-slate-600 border-slate-200"
                      }`}
                    >
                      {isAssigned ? (
                        <>
                          <Eye className="w-3 h-3" /> Visible
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-3 h-3" /> Disabled
                        </>
                      )}
                    </button>

                    {isAssigned ? (
                      <button
                        type="button"
                        disabled={isUpdating}
                        onClick={() => handleTogglePermission(payslip, false)}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 inline-flex items-center gap-1 cursor-pointer"
                      >
                        {isUpdating ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Lock className="w-3 h-3" />
                        )}
                        Disable
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={isUpdating}
                        onClick={() => handleTogglePermission(payslip, true)}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-[#018ffc] inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        {isUpdating ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : wasPreviouslyAssigned ? (
                          <RotateCcw className="w-3 h-3" />
                        ) : (
                          <Send className="w-3 h-3" />
                        )}
                        {wasPreviouslyAssigned ? "Reassign" : "Assign"}
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="py-10 text-center text-sm text-slate-500">
              No payslips match the current filters.
            </div>
          )}
        </div>
      </div>

      <GeneratePayslipModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onPayslipGenerated={handlePayslipGenerated}
      />

      <PayslipPreviewModal
        isOpen={Boolean(previewPayslip)}
        onClose={() => setPreviewTarget(null)}
        payslip={previewPayslip}
        onDownload={handleDownload}
        canManagePermission
        onTogglePermission={handleTogglePermission}
        isUpdatingPermission={previewUpdating}
      />
    </div>
  );
};

export default PayslipsTab;

import React, { useState, useEffect, useMemo, useRef } from "react";
import { Download, Wallet, FileText, RefreshCw, Eye } from "lucide-react";
import axios from "../../../axiosConfig";
import supabase from "../../../supabaseClient";
import { PayslipTemplate } from "./PayslipTemplate";
import PayslipPreviewModal from "./PayslipPreviewModal";
import { printComponent } from "../../../utils/print";
import {
  formatINR,
  formatMonthLabel,
  buildPayslipTemplateData,
} from "./payslipDownload";

const NormalPayrollView = () => {
  const [payslips, setPayslips] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [previewPayslipId, setPreviewPayslipId] = useState(null);

  const fetchRef = useRef(null);

  const fetchMyPayslips = async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    setError("");
    try {
      const res = await axios.get("/payroll/payslips/my");
      setPayslips(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Error fetching my payslips:", err);
      if (!silent) {
        setError(err.response?.data?.message || "Failed to load your payslips.");
      }
    } finally {
      if (!silent) setLoading(false);
    }
  };

  fetchRef.current = fetchMyPayslips;

  useEffect(() => {
    fetchMyPayslips();

    const channel = supabase.channel("payroll-realtime", {
      config: { broadcast: { self: false } },
    });

    channel
      .on("broadcast", { event: "PAYSLIP_PERMISSION_CHANGED" }, () => {
        fetchRef.current?.({ silent: true });
      })
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "payroll_members",
        },
        () => {
          fetchRef.current?.({ silent: true });
        }
      )
      .subscribe();

    const handleFocus = () => fetchRef.current?.({ silent: true });
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        fetchRef.current?.({ silent: true });
      }
    };

    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      supabase.removeChannel(channel);
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  const latestNet = useMemo(
    () => (payslips[0] ? Number(payslips[0].summary?.net) || 0 : 0),
    [payslips]
  );

  const previewPayslip = useMemo(() => {
    if (!previewPayslipId) return null;
    return payslips.find((p) => (p._id || p.id) === previewPayslipId) || null;
  }, [payslips, previewPayslipId]);

  const handleDownload = (payslip) => {
    printComponent(<PayslipTemplate {...buildPayslipTemplateData(payslip)} />);
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Employee Compensation Header */}
      <div className="rounded-3xl bg-[#0B1220] text-white p-6 sm:p-7 border border-slate-800 shadow-xl flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#018ffc] to-[#005bb5] flex items-center justify-center shrink-0 shadow-lg shadow-sky-500/25">
            <Wallet className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
              My Compensation &amp; Payslips
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
              Access official payslips released to your account by payroll administration.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 sm:text-right">
          <div className="px-4 py-2.5 rounded-2xl bg-slate-900 border border-slate-800">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Latest Net Pay
            </span>
            <span className="text-lg font-black text-emerald-400 tabular-nums">
              {formatINR(latestNet)}
            </span>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-center justify-between gap-3">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => fetchMyPayslips()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Retry
          </button>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200/80 bg-slate-50/50 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <FileText className="w-4 h-4 text-[#018ffc]" />
            <h2 className="text-base font-extrabold text-slate-900">Released Payslips</h2>
          </div>
          <span className="text-xs font-semibold text-slate-500 tabular-nums">
            {payslips.length} available
          </span>
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading payslips...</div>
        ) : payslips.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[640px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-5">Employee</th>
                  <th className="py-3.5 px-4">Pay Period</th>
                  <th className="py-3.5 px-4">Gross / Deductions</th>
                  <th className="py-3.5 px-4">Net Salary</th>
                  <th className="py-3.5 px-4">Permissions</th>
                  <th className="py-3.5 px-5 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {payslips.map((payslip, idx) => {
                  const empName =
                    payslip.payrollMemberId?.adminId?.name ||
                    payslip.payrollMemberId?.name ||
                    "Employee";
                  const gross = Number(payslip.summary?.gross) || 0;
                  const deductions = Number(payslip.summary?.totalDeductions) || 0;
                  const net = Number(payslip.summary?.net) || 0;
                  const slipId = payslip._id || payslip.id;

                  return (
                    <tr key={slipId || idx} className="hover:bg-slate-50/80">
                      <td className="py-3.5 px-5 font-bold text-slate-900">{empName}</td>
                      <td className="py-3.5 px-4">
                        <span className="inline-flex px-2.5 py-1 rounded-lg text-xs font-bold bg-slate-100 text-slate-800 border border-slate-200/80">
                          {formatMonthLabel(payslip.month)}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 tabular-nums text-xs">
                        <span className="text-emerald-700 font-semibold">+{formatINR(gross)}</span>
                        <span className="mx-1.5 text-slate-300">/</span>
                        <span className="text-rose-600 font-medium">-{formatINR(deductions)}</span>
                      </td>
                      <td className="py-3.5 px-4 font-black text-slate-900 tabular-nums">
                        {formatINR(net)}
                      </td>
                      <td className="py-3.5 px-4">
                        <button
                          type="button"
                          onClick={() => setPreviewPayslipId(slipId)}
                          title="Click to view payslip"
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 hover:border-emerald-300 transition-all cursor-pointer"
                        >
                          <Eye className="w-3 h-3" /> Visible
                        </button>
                      </td>
                      <td className="py-3.5 px-5 text-center">
                        <button
                          type="button"
                          onClick={() => handleDownload(payslip)}
                          title="Download Payslip"
                          aria-label={`Download ${formatMonthLabel(payslip.month)} payslip`}
                          className="w-9 h-9 rounded-xl inline-flex items-center justify-center bg-slate-50 hover:bg-sky-50 text-slate-600 hover:text-[#005bb5] border border-slate-200 hover:border-sky-200 transition-all cursor-pointer"
                        >
                          <Download className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-12 px-6 text-center space-y-1">
            <p className="text-sm font-semibold text-slate-700">No payslips available yet</p>
            <p className="text-xs text-slate-400">
              Payslips appear here once released by the payroll administrator.
            </p>
          </div>
        )}
      </div>

      <PayslipPreviewModal
        isOpen={Boolean(previewPayslip)}
        onClose={() => setPreviewPayslipId(null)}
        payslip={previewPayslip}
        onDownload={handleDownload}
      />
    </div>
  );
};

export default NormalPayrollView;

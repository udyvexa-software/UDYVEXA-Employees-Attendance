import React, { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  Download,
  Eye,
  EyeOff,
  Send,
  RotateCcw,
  Lock,
  Loader2,
  FileText,
} from "lucide-react";
import { PayslipTemplate } from "./PayslipTemplate";
import { buildPayslipTemplateData, formatMonthLabel } from "./payslipDownload";

const PayslipPreviewModal = ({
  isOpen,
  onClose,
  payslip,
  onDownload,
  canManagePermission = false,
  onTogglePermission,
  isUpdatingPermission = false,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const member = payslip?.payrollMemberId || {};
  const empName = member?.adminId?.name || member?.name || "Employee";
  const monthLabel = formatMonthLabel(payslip?.month);
  const isAssigned = payslip?.isAssigned === true;
  const wasPreviouslyAssigned = (Number(payslip?.assignedCount) || 0) > 0;

  return (
    <AnimatePresence>
      {isOpen && payslip && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-5 overflow-hidden">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm"
          />

          {/* Preview Window */}
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="payslip-preview-title"
            initial={{ opacity: 0, scale: 0.97, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 12 }}
            transition={{ duration: 0.2 }}
            className="relative z-10 w-full max-w-5xl max-h-[94vh] bg-white rounded-2xl shadow-2xl border border-slate-800 overflow-hidden flex flex-col"
          >
            {/* Dark Executive Toolbar */}
            <div className="px-4 sm:px-6 py-3.5 bg-[#0B1220] text-white border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#018ffc] to-[#005bb5] flex items-center justify-center shrink-0">
                  <FileText className="w-4 h-4 text-white" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2
                      id="payslip-preview-title"
                      className="text-sm sm:text-base font-bold text-white truncate"
                    >
                      {empName} — {monthLabel}
                    </h2>
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                        isAssigned
                          ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                          : "bg-slate-800 text-slate-300 border-slate-700"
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
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 truncate">
                    Live Payslip Preview &bull;{" "}
                    {isAssigned
                      ? "Active on employee portal"
                      : "Hidden from employee portal until assigned"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {canManagePermission && onTogglePermission && (
                  isAssigned ? (
                    <button
                      type="button"
                      disabled={isUpdatingPermission}
                      onClick={() => onTogglePermission(payslip, false)}
                      className="px-3 py-2 rounded-xl text-xs font-semibold text-rose-200 bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 transition-colors inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                    >
                      {isUpdatingPermission ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Lock className="w-3.5 h-3.5" />
                      )}
                      Disable
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={isUpdatingPermission}
                      onClick={() => onTogglePermission(payslip, true)}
                      className="px-3.5 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-[#018ffc] to-[#005bb5] hover:brightness-110 transition-all inline-flex items-center gap-1.5 shadow-sm disabled:opacity-50 cursor-pointer"
                    >
                      {isUpdatingPermission ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : wasPreviouslyAssigned ? (
                        <RotateCcw className="w-3.5 h-3.5" />
                      ) : (
                        <Send className="w-3.5 h-3.5" />
                      )}
                      {wasPreviouslyAssigned ? "Reassign" : "Assign"}
                    </button>
                  )
                )}

                <button
                  type="button"
                  onClick={() => onDownload(payslip)}
                  title="Download / Print Payslip"
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Print / PDF
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close payslip preview"
                  className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Scrollable A4 Preview Canvas */}
            <div className="flex-1 overflow-auto bg-slate-200/80 p-3 sm:p-6">
              <div className="w-fit mx-auto shadow-2xl rounded-sm overflow-hidden">
                <PayslipTemplate {...buildPayslipTemplateData(payslip)} />
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default PayslipPreviewModal;

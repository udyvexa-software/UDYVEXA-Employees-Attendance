import React, { useState } from "react";
import { motion } from "framer-motion";
import { Wallet, FileSpreadsheet, Users, ShieldCheck, Calendar } from "lucide-react";
import MembersTab from "../payroll/MembersTab";
import PayslipsTab from "../payroll/PayslipsTab";
import NormalPayrollView from "../payroll/NormalPayrollView";

const NAV_TABS = [
  { id: "payslips", label: "Payslips Ledger", icon: FileSpreadsheet },
  { id: "members", label: "Payroll Directory", icon: Users },
];

const getCurrentCycleLabel = () =>
  new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    month: "short",
    year: "numeric",
  }).format(new Date());

const SupremePayrollView = () => {
  const [activeTab, setActiveTab] = useState("payslips");
  const currentCycle = getCurrentCycleLabel();

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Executive Dark Command Header */}
      <div className="relative overflow-hidden rounded-3xl bg-[#0B1220] text-white border border-slate-800/90 shadow-xl">
        <div
          className="absolute inset-0 pointer-events-none opacity-40"
          style={{
            backgroundImage:
              "radial-gradient(circle at 12% 20%, rgba(1, 143, 252, 0.28), transparent 45%), radial-gradient(circle at 88% 80%, rgba(16, 185, 129, 0.14), transparent 45%)",
          }}
        />

        <div className="relative z-10 px-6 py-6 sm:px-8 sm:py-7 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="flex items-start sm:items-center gap-4">
            <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-[#018ffc] to-[#005bb5] flex items-center justify-center shadow-lg shadow-sky-500/25 shrink-0 border border-sky-400/30">
              <Wallet className="w-6 h-6 text-white" />
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white">
                  Payroll &amp; Compensation
                </h1>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  <ShieldCheck className="w-3 h-3" />
                  Admin Control
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-400">
                Disburse monthly payslips, govern employee portal release permissions, and manage compensation structures.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3 self-start lg:self-auto">
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900/90 border border-slate-800 text-xs font-semibold text-slate-300">
              <Calendar className="w-3.5 h-3.5 text-[#018ffc]" />
              <span>Cycle: {currentCycle}</span>
            </div>

            {/* Integrated Segmented Tab Switch */}
            <div className="inline-flex p-1 rounded-2xl bg-slate-900/95 border border-slate-800">
              {NAV_TABS.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`relative px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors flex items-center gap-2 cursor-pointer ${
                      active ? "text-white" : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="payroll-active-tab"
                        transition={{ type: "spring", stiffness: 380, damping: 32 }}
                        className="absolute inset-0 rounded-xl bg-gradient-to-r from-[#018ffc] to-[#005bb5] shadow-md shadow-sky-500/25"
                      />
                    )}
                    <Icon className="w-4 h-4 relative z-10" />
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Active Workspace */}
      <div>
        {activeTab === "payslips" && <PayslipsTab />}
        {activeTab === "members" && <MembersTab />}
      </div>
    </div>
  );
};

const PayrollSection = ({ role }) => {
  if (role === "Supreme") {
    return <SupremePayrollView />;
  }
  return <NormalPayrollView />;
};

export default PayrollSection;

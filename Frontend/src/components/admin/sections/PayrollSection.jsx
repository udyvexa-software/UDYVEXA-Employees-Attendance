import React, { useState } from "react";
import { CreditCard, Sparkles } from "lucide-react";
import MembersTab from "../payroll/MembersTab";
import PayslipsTab from "../payroll/PayslipsTab";
import NormalPayrollView from "../payroll/NormalPayrollView";

const SupremePayrollView = () => {
  const [activeTab, setActiveTab] = useState("payslips");

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Hero Header Banner */}
      <div className="bg-gradient-to-r from-sky-50/90 via-blue-50/40 to-white rounded-3xl p-6 border border-sky-100 shadow-xs relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-4 relative z-10">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#018ffc] to-[#005bb5] text-white flex items-center justify-center shadow-lg shadow-blue-500/30 shrink-0">
            <CreditCard className="w-7 h-7" />
          </div>
          <div>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">
              Enterprise Payroll
            </h2>
            <p className="text-sm text-slate-500 mt-0.5 font-normal">
              Manage salary structures, generate monthly payslips, and review compensation
            </p>
          </div>
        </div>

        <div className="hidden lg:flex flex-col items-end relative z-10 text-right pr-2">
          <span className="text-xs font-bold text-slate-800 tracking-wide flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#018ffc]" />
            Compensation & Benefits
          </span>
          <span className="text-[11px] text-sky-600 font-medium">
            UDYVEXA Financial Suite
          </span>
        </div>
      </div>

      {/* Pill Tabs (Image 2 style) */}
      <div className="bg-white rounded-2xl p-1.5 shadow-2xs border border-slate-200/80 inline-flex gap-2">
        <button
          onClick={() => setActiveTab("payslips")}
          className={`py-2 px-5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
            activeTab === "payslips"
              ? "bg-[#018ffc] text-white shadow-md shadow-blue-500/25"
              : "text-slate-600 hover:text-slate-900 hover:bg-slate-100 font-medium"
          }`}
        >
          Payslips Management
        </button>
        <button
          onClick={() => setActiveTab("members")}
          className={`py-2 px-5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
            activeTab === "members"
              ? "bg-[#018ffc] text-white shadow-md shadow-blue-500/25"
              : "text-slate-600 hover:text-slate-900 hover:bg-slate-100 font-medium"
          }`}
        >
          Payroll Members
        </button>
      </div>

      <div>
        {activeTab === "members" && <MembersTab />}
        {activeTab === "payslips" && <PayslipsTab />}
      </div>
    </div>
  );
};

const PayrollSection = ({ role }) => {
  if (role === "Supreme") {
    return <SupremePayrollView />;
  } else {
    return <NormalPayrollView />;
  }
};

export default PayrollSection;

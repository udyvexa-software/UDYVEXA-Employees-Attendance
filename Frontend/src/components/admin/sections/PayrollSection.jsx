import React, { useState } from "react";
import MembersTab from "../payroll/MembersTab";
import PayslipsTab from "../payroll/PayslipsTab";

import NormalPayrollView from "../payroll/NormalPayrollView";

const SupremePayrollView = () => {
  const [activeTab, setActiveTab] = useState("payslips");

  return (
    <div>
      <div className="flex border-b mb-4">
        <button
          onClick={() => setActiveTab("payslips")}
          className={`py-2 px-4 ${activeTab === "payslips" ? "border-b-2 border-blue-500 font-semibold" : ""}`}
        >
          Payslips
        </button>
        <button
          onClick={() => setActiveTab("members")}
          className={`py-2 px-4 ${activeTab === "members" ? "border-b-2 border-blue-500 font-semibold" : ""}`}
        >
          Members
        </button>
      </div>
      {activeTab === "members" && <MembersTab />}
      {activeTab === "payslips" && <PayslipsTab />}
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

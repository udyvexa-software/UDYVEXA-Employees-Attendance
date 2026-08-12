import React from "react";

// ðŸ” DUMMY LOGO PATH â€” replace later
import companyLogo from "../../../assets/AspireLogo.webp";

const PageWrapper = ({ children }) => (
  <div
    id="payslip-pdf"
    className="w-[210mm] max-w-[210mm] min-h-[297mm] bg-white text-gray-800 p-8 mx-auto box-border flex flex-col page-break"
  >
    {children}
  </div>
);

const Header = ({ company = {}, month = "" }) => (
  <div className="flex items-center justify-between border-b-4 border-indigo-700 pb-4 mb-6">
    {/* Company Logo */}
    <div className="flex items-center gap-4">
      <img
        src={companyLogo}
        alt="Company Logo"
        className="h-14 w-auto object-contain"
      />
      <div>
        <h1 className="text-xl font-bold text-indigo-700">Salary Statement</h1>
        <p className="text-sm text-gray-600">For the month of {month || "N/A"}</p>
      </div>
    </div>

    {/* Company Info */}
    <div className="text-right text-sm">
      <p className="font-semibold">{company.name || "AspireNext Academy Pvt Ltd"}</p>
      <p className="text-gray-600">{company.address1 || "HITEC City, Kondapur"}</p>
      <p className="text-gray-600">{company.address2 || "Hyderabad – 500084"}</p>
    </div>
  </div>
);

const InfoGrid = ({ data = [] }) => (
  <div className="grid grid-cols-2 gap-6 text-sm mb-6">
    {data.map((item, index) => (
      <div
        key={index}
        className="flex justify-between border-b border-gray-200 pb-1"
      >
        <span className="text-gray-500">{item.label}</span>
        <span className="font-medium">{item.value || "N/A"}</span>
      </div>
    ))}
  </div>
);

const SalaryTable = ({ title, rows = [] }) => (
  <div>
    <h3 className="font-semibold text-gray-700 mb-2">{title}</h3>
    <table className="w-full border border-gray-300 text-sm">
      <thead className="bg-gray-100">
        <tr>
          <th className="border px-3 py-2 text-left">Component</th>
          <th className="border px-3 py-2 text-right">Amount</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row, index) => (
          <tr key={index}>
            <td className="border px-3 py-2">{row.label}</td>
            <td className="border px-3 py-2 text-right">
              {(row.amount || 0).toLocaleString()}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

const SummaryBox = ({ label, value, highlight }) => (
  <div
    className={`p-4 border rounded ${
      highlight ? "border-indigo-700 bg-gray-50" : "border-gray-300"
    }`}
  >
    <p className="text-sm text-gray-600">{label}</p>
    <p className="text-xl font-bold">{value}</p>
  </div>
);

export const PayslipTemplate = ({
  company = {},
  month = "",
  employee = {},
  earnings = [],
  deductions = [],
  summary = { gross: 0, deductions: 0, net: 0 },
}) => {
  return (
    <PageWrapper>
      <Header company={company} month={month} />

      {/* Employee Details */}
      <InfoGrid
        data={[
          { label: "Employee Name", value: employee?.name || "Employee" },
          { label: "Employee Code", value: employee?.code || "N/A" },
          { label: "PAN", value: employee?.pan || "N/A" },
          { label: "UAN", value: employee?.uan || "N/A" },
          { label: "Date of Joining", value: employee?.doj || "N/A" },
          { label: "Gender", value: employee?.gender || "N/A" },
          { label: "Bank Name", value: employee?.bank || "N/A" },
          { label: "Account No.", value: employee?.account || "N/A" },
          { label: "Total Days", value: employee?.totalDays || 30 },
          { label: "Payable Days", value: employee?.payableDays || 30 },
        ]}
      />

      {/* Earnings & Deductions */}
      <div className="grid grid-cols-2 gap-6 mb-6">
        <SalaryTable title="Earnings" rows={earnings} />
        <SalaryTable title="Deductions" rows={deductions} />
      </div>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-6 mt-6 mb-6">
        <SummaryBox label="Gross Earnings" value={`₹${(summary?.gross || 0).toLocaleString()}`} />
        <SummaryBox label="Total Deductions" value={`₹${(summary?.deductions || 0).toLocaleString()}`} />
        <SummaryBox
          label="Net Salary Payable"
          value={`₹${(summary?.net || 0).toLocaleString()}`}
          highlight
        />
      </div>

      {/* Footer */}
      <div className="mt-auto text-xs text-gray-500 border-t pt-3">
        This is a computer-generated payslip and does not require a signature or
        stamp.
      </div>
    </PageWrapper>
  );
};

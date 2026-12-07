import React from "react";
import companyLogo from "../../../assets/udyvexa-logo.png";
import watermarkSymbol from "../../../assets/udyvexa-mark.png";
import {
  UDYVEXA_COMPANY_DETAILS,
  formatFullMonthLabel,
  formatINR,
  numberToIndianWords,
} from "./payslipDownload";

const computeSharePct = (amount, gross) => {
  const g = Number(gross) || 0;
  if (g <= 0) return "0.0%";
  return `${(((Number(amount) || 0) / g) * 100).toFixed(1)}%`;
};

const LedgerCard = ({ title, variant, rows = [], totalLabel, totalAmount, grossBase }) => {
  const isEarnings = variant === "earnings";
  const headerClass = isEarnings
    ? "bg-emerald-50/90 text-emerald-800 border-b border-slate-200"
    : "bg-rose-50/90 text-rose-800 border-b border-slate-200";

  return (
    <div className="border border-slate-300 rounded-xl overflow-hidden bg-white/80 flex flex-col">
      <div
        className={`px-4 py-3 text-[11px] font-extrabold uppercase tracking-wider grid grid-cols-[1fr_56px_90px] items-center ${headerClass}`}
      >
        <span>{title}</span>
        <span className="text-right">Share</span>
        <span className="text-right">Amount (₹)</span>
      </div>

      <div className="flex-1 divide-y divide-slate-100">
        {rows.length > 0 ? (
          rows.map((row, index) => (
            <div
              key={`${row.label}-${index}`}
              className="grid grid-cols-[1fr_56px_90px] items-center px-4 py-3 text-xs"
            >
              <span className="text-slate-700 font-medium truncate pr-2">{row.label}</span>
              <span className="text-right text-[11px] font-semibold text-slate-500 tabular-nums">
                {computeSharePct(row.amount, grossBase)}
              </span>
              <span className="text-right font-bold text-slate-900 tabular-nums">
                {formatINR(row.amount)}
              </span>
            </div>
          ))
        ) : (
          <div className="px-4 py-6 text-xs text-slate-400 text-center">No line items</div>
        )}
      </div>

      <div className="flex items-center justify-between px-4 py-3 text-xs font-extrabold border-t border-slate-300 bg-slate-50/90 text-slate-900 tabular-nums">
        <span>{totalLabel}</span>
        <span>{formatINR(totalAmount)}</span>
      </div>
    </div>
  );
};

export const PayslipTemplate = ({
  company = {},
  month = "",
  employee = {},
  earnings = [],
  deductions = [],
  summary = { gross: 0, deductions: 0, net: 0 },
}) => {
  const companyName = company.name || UDYVEXA_COMPANY_DETAILS.name;
  const companyCin = company.cin || UDYVEXA_COMPANY_DETAILS.cin;
  const address1 = company.address1 || UDYVEXA_COMPANY_DETAILS.address1;
  const address2 = company.address2 || UDYVEXA_COMPANY_DETAILS.address2;
  const address3 = company.address3 || UDYVEXA_COMPANY_DETAILS.address3;

  const gross = Number(summary?.gross) || 0;
  const totalDeductions = Number(summary?.deductions) || 0;
  const net = Number(summary?.net) || 0;

  const totalDays = Number(employee?.totalDays) || 30;
  const payableDays =
    employee?.payableDays !== undefined && employee?.payableDays !== null
      ? Number(employee.payableDays)
      : totalDays;
  const lopDays = Math.max(0, totalDays - payableDays);

  const fullMonth = formatFullMonthLabel(month);

  const employeeRowsLeft = [
    { label: "Employee Name", value: employee?.name || "Employee" },
    { label: "Employee Code", value: employee?.code || "N/A" },
    { label: "Date of Joining", value: employee?.doj || "N/A" },
    { label: "Gender", value: employee?.gender || "N/A" },
  ];

  const employeeRowsRight = [
    { label: "PAN Number", value: employee?.pan || "N/A" },
    { label: "UAN Number", value: employee?.uan || "N/A" },
    { label: "Bank Name", value: employee?.bank || "N/A" },
    { label: "Account Number", value: employee?.account || "N/A" },
  ];

  return (
    <div
      id="payslip-pdf"
      className="relative w-[210mm] max-w-[210mm] h-[295mm] max-h-[295mm] bg-white text-slate-800 mx-auto box-border flex flex-col overflow-hidden page-break"
      style={{ WebkitPrintColorAdjust: "exact", printColorAdjust: "exact" }}
    >
      {/* Top Corporate Blue Accent Bar */}
      <div
        className="h-2 w-full shrink-0"
        style={{
          background: "linear-gradient(90deg, #003d82 0%, #005bb5 45%, #018ffc 100%)",
        }}
      />

      {/* Centered Light Symbol-Only Watermark (print-safe class, never uses .watermark) */}
      <div className="payslip-center-emblem absolute inset-0 flex items-center justify-center pointer-events-none select-none z-0">
        <img
          src={watermarkSymbol}
          alt=""
          aria-hidden="true"
          className="w-[340px] h-auto object-contain opacity-[0.13] brightness-110 saturate-105"
        />
      </div>

      {/* Main A4 Content */}
      <div className="relative z-10 px-10 pt-7 pb-6 flex flex-col flex-1">
        {/* Header: Official Logo (Left) | Company Name, Western Aqua Address & CIN (Right) */}
        <header className="flex items-center justify-between gap-6 pb-4 border-b border-blue-100">
          <div className="flex items-center">
            <img
              src={companyLogo}
              alt="UDYVEXA Logo"
              className="h-[54px] w-auto object-contain"
            />
          </div>

          <div className="text-right text-[11.5px] leading-snug text-slate-600">
            <p className="text-[13.5px] font-extrabold text-[#004494] mb-0.5">{companyName}</p>
            <p>{address1}</p>
            <p>{address2}</p>
            <p>{address3}</p>
            <p className="mt-1 text-[11px] font-bold text-[#005bb5] tracking-wide">
              {companyCin}
            </p>
          </div>
        </header>

        {/* Centered Top Middle Payslip Heading */}
        <div className="mt-5 text-center">
          <h1 className="text-[17px] font-black uppercase tracking-[0.1em] text-[#004494]">
            Salary Payslip &bull; {fullMonth}
          </h1>
        </div>

        {/* Corporate Blue Cycle / Payable / LOP / Verified Banner */}
        <div
          className="mt-4 rounded-xl px-6 py-2 text-white grid grid-cols-[1fr_1fr_1fr_auto] items-center gap-4 shadow-sm"
          style={{
            background: "linear-gradient(135deg, #004b9a 0%, #0066cc 55%, #018ffc 100%)",
          }}
        >
          <div>
            <p className="text-[9.5px] font-bold uppercase tracking-wider text-blue-100 leading-none">
              Cycle Days
            </p>
            <p className="mt-1 text-[14px] font-extrabold text-white tabular-nums leading-none">
              {totalDays} Days
            </p>
          </div>

          <div>
            <p className="text-[9.5px] font-bold uppercase tracking-wider text-blue-100 leading-none">
              Payable Days
            </p>
            <p className="mt-1 text-[14px] font-extrabold text-white tabular-nums leading-none">
              {payableDays} Days
            </p>
          </div>

          <div>
            <p className="text-[9.5px] font-bold uppercase tracking-wider text-blue-100 leading-none">
              LOP Days
            </p>
            <p className="mt-1 text-[14px] font-extrabold text-white tabular-nums leading-none">
              {lopDays} Days
            </p>
          </div>

          <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-white/20 border border-white/40 text-white whitespace-nowrap leading-none">
            &#10003; Verified
          </span>
        </div>

        {/* Employee & Statutory Details */}
        <div className="mt-6 mb-2.5 flex items-center justify-between">
          <h2 className="text-[10.5px] font-extrabold uppercase tracking-widest text-[#005bb5]">
            Employee &amp; Statutory Details
          </h2>
          <span className="text-[10.5px] font-semibold text-slate-500">
            Confidential Payroll Record
          </span>
        </div>

        <div className="border border-blue-100 bg-sky-50/40 rounded-xl px-5 py-4 grid grid-cols-2 gap-x-8 gap-y-3">
          {[0, 1, 2, 3].map((rowIdx) => {
            const left = employeeRowsLeft[rowIdx];
            const right = employeeRowsRight[rowIdx];
            const isLast = rowIdx === 3;
            return (
              <React.Fragment key={left.label}>
                <div
                  className={`flex items-center justify-between text-xs ${
                    isLast ? "" : "pb-2 border-b border-dashed border-blue-100"
                  }`}
                >
                  <span className="text-slate-500 font-medium">{left.label}</span>
                  <span className="text-slate-900 font-bold tabular-nums">{left.value}</span>
                </div>
                <div
                  className={`flex items-center justify-between text-xs ${
                    isLast ? "" : "pb-2 border-b border-dashed border-blue-100"
                  }`}
                >
                  <span className="text-slate-500 font-medium">{right.label}</span>
                  <span className="text-slate-900 font-bold tabular-nums">{right.value}</span>
                </div>
              </React.Fragment>
            );
          })}
        </div>

        {/* Compensation Breakdown */}
        <div className="mt-6 mb-2.5 flex items-center justify-between">
          <h2 className="text-[10.5px] font-extrabold uppercase tracking-widest text-[#005bb5]">
            Compensation Breakdown
          </h2>
          <span className="text-[10.5px] font-semibold text-slate-500">Currency: INR (₹)</span>
        </div>

        <div className="grid grid-cols-2 gap-5">
          <LedgerCard
            title="Earnings"
            variant="earnings"
            rows={earnings}
            totalLabel="Gross Earnings"
            totalAmount={gross}
            grossBase={gross}
          />
          <LedgerCard
            title="Deductions"
            variant="deductions"
            rows={deductions}
            totalLabel="Total Deductions"
            totalAmount={totalDeductions}
            grossBase={gross}
          />
        </div>

        {/* Summary & Amount in Words */}
        <div className="mt-6 border border-blue-200 rounded-xl overflow-hidden bg-white/85">
          <div className="grid grid-cols-[1fr_1fr_1.25fr]">
            <div className="px-5 py-2.5 border-r border-blue-100">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 leading-tight">
                Gross Earnings
              </p>
              <p className="mt-0.5 text-[17px] font-extrabold text-slate-900 tabular-nums leading-tight">
                {formatINR(gross)}
              </p>
            </div>

            <div className="px-5 py-2.5 border-r border-blue-100">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 leading-tight">
                Total Deductions
              </p>
              <p className="mt-0.5 text-[17px] font-extrabold text-slate-900 tabular-nums leading-tight">
                {formatINR(totalDeductions)}
              </p>
            </div>

            <div
              className="px-5 py-2.5 text-white"
              style={{
                background: "linear-gradient(135deg, #004b9a 0%, #0066cc 60%, #018ffc 100%)",
              }}
            >
              <p className="text-[10px] font-bold uppercase tracking-wider text-blue-100 leading-tight">
                Net Salary Payable
              </p>
              <p className="mt-0.5 text-[19px] font-black text-white tabular-nums leading-tight">
                {formatINR(net)}
              </p>
            </div>
          </div>

          <div className="px-5 py-1.5 bg-blue-50/90 border-t border-blue-100 text-[11px] text-blue-900">
            Amount in Words:{" "}
            <strong className="text-[#004494]">{numberToIndianWords(net)}</strong>
          </div>
        </div>

        {/* Unified Bottom Footer (Issued By above line + Preserved Disclaimer below line) */}
        <div className="mt-auto space-y-2.5">
          <div className="flex items-center justify-between text-[11px] text-slate-600">
            <span>
              <strong className="text-[#004494]">Issued By:</strong> UDYVEXA Payroll &amp;
              Compensation Suite &nbsp;&bull;&nbsp;{" "}
              <strong className="text-[#004494]">Cycle:</strong> {month || "N/A"}
            </span>
            <span className="font-semibold text-slate-700">&#10003; Digitally Verified Statement</span>
          </div>
          <footer className="pt-3 border-t border-slate-300 text-[11px] text-slate-500">
            This is a computer-generated payslip and does not require a signature or stamp.
          </footer>
        </div>
      </div>
    </div>
  );
};

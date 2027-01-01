import React, { useState, useEffect } from "react";
import axios from "../../../axiosConfig";
import { X, FileText, Check } from "lucide-react";

const GeneratePayslipModal = ({ isOpen, onClose, onPayslipGenerated }) => {
  const [members, setMembers] = useState([]);
  const [selectedMember, setSelectedMember] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [payslipData, setPayslipData] = useState({
    totalDays: 30,
    payableDays: 30,
    variableAllowance: 0,
  });

  useEffect(() => {
    if (isOpen) {
      setError("");
      axios
        .get("/payroll/members")
        .then((res) => setMembers(Array.isArray(res.data) ? res.data : []))
        .catch((err) => {
          console.error(err);
          setError("Failed to load payroll members.");
        });
    }
  }, [isOpen]);

  const handleGenerate = () => {
    if (submitting) return;
    const memberData = members.find((m) => m._id === selectedMember);
    if (!memberData) return;

    const totalDays = Number(payslipData.totalDays);
    const payableDays = Number(payslipData.payableDays);
    if (isNaN(totalDays) || totalDays <= 0 || isNaN(payableDays) || payableDays < 0 || payableDays > totalDays) {
      setError("Payable days must be between 0 and Total days.");
      return;
    }

    setError("");
    setSubmitting(true);

    const varAllowance = Number(payslipData.variableAllowance) || 0;
    const specialAllowance = Number(memberData.specialAllowance) || 0;
    const gross =
      (Number(memberData.basicSalary) || 0) +
      (Number(memberData.houseRentAllowance) || 0) +
      specialAllowance +
      varAllowance;
    const totalDeductions =
      (Number(memberData.employeePF) || 0) +
      (Number(memberData.professionalTax) || 0) +
      (Number(memberData.incomeTax) || 0);
    const net = gross - totalDeductions;

    const istMonth = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
    }).format(new Date()).slice(0, 7);

    const finalPayslip = {
      payrollMemberId: selectedMember,
      month: istMonth, // YYYY-MM (IST)
      totalDays,
      payableDays,
      annualCTC: Number(memberData.annualCTC) || 0,
      employerPF: Number(memberData.employerPF) || 0,
      pfMode: memberData.pfMode || "cap",
      earnings: [
        { label: "Basic Salary", amount: memberData.basicSalary || 0 },
        {
          label: "House Rent Allowance",
          amount: memberData.houseRentAllowance || 0,
        },
        ...(specialAllowance > 0
          ? [{ label: "Special / Conveyance Allowance", amount: specialAllowance }]
          : []),
        { label: "Variable Allowance", amount: varAllowance },
      ],
      deductions: [
        { label: "Employee PF", amount: memberData.employeePF || 0 },
        { label: "Professional Tax", amount: memberData.professionalTax || 0 },
        { label: "Income Tax", amount: memberData.incomeTax || 0 },
      ],
      summary: {
        gross,
        totalDeductions,
        net,
      },
    };

    axios
      .post("/payroll/payslips", finalPayslip)
      .then(() => {
        onPayslipGenerated();
        onClose();
      })
      .catch((err) => {
        console.error(err);
        setError(err.response?.data?.message || "Failed to generate payslip.");
      })
      .finally(() => {
        setSubmitting(false);
      });
  };

  if (!isOpen) return null;

  const selectedMemberData = members.find((m) => m._id === selectedMember);

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 sm:p-6 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-200 my-auto">
        {/* HEADER */}
        <div className="flex justify-between items-center px-6 py-4 border-b border-slate-200 bg-slate-50/50 shrink-0">
          <div>
            <h2 className="text-xl font-bold text-slate-800">Generate Payslip</h2>
            <p className="text-xs text-slate-500 mt-0.5">Select a staff member and specify payable days</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* BODY */}
        <div className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-xs font-medium">
              {error}
            </div>
          )}
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">
              Select Payroll Member <span className="text-red-500">*</span>
            </label>
            <select
              value={selectedMember}
              onChange={(e) => setSelectedMember(e.target.value)}
              className="w-full h-10 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all"
            >
              <option value="">Choose a staff member...</option>
              {members.map((member) => (
                <option key={member._id} value={member._id}>
                  {member.name}
                </option>
              ))}
            </select>
          </div>

          {selectedMemberData && (
            <div className="space-y-4 pt-2 border-t border-slate-100">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Total Days
                  </label>
                  <input
                    type="number"
                    value={payslipData.totalDays}
                    onChange={(e) =>
                      setPayslipData({
                        ...payslipData,
                        totalDays: e.target.value,
                      })
                    }
                    className="w-full h-10 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Payable Days
                  </label>
                  <input
                    type="number"
                    value={payslipData.payableDays}
                    onChange={(e) =>
                      setPayslipData({
                        ...payslipData,
                        payableDays: e.target.value,
                      })
                    }
                    className="w-full h-10 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all"
                  />
                </div>
              </div>

              <div className="bg-slate-50/70 p-4 rounded-xl border border-slate-200/80 space-y-2 text-xs text-slate-600">
                <div className="flex justify-between">
                  <span>Basic Salary</span>
                  <span className="font-semibold text-slate-800">₹ {selectedMemberData.basicSalary || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span>HRA</span>
                  <span className="font-semibold text-slate-800">₹ {selectedMemberData.houseRentAllowance || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span>Special / Conveyance Allowance</span>
                  <span className="font-semibold text-slate-800">₹ {selectedMemberData.specialAllowance || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span>Employer PF (CTC)</span>
                  <span className="font-semibold text-slate-800">₹ {selectedMemberData.employerPF || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span>Employee PF</span>
                  <span className="font-semibold text-slate-800">₹ {selectedMemberData.employeePF || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span>Professional Tax</span>
                  <span className="font-semibold text-slate-800">₹ {selectedMemberData.professionalTax || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span>Income Tax</span>
                  <span className="font-semibold text-slate-800">₹ {selectedMemberData.incomeTax || 0}</span>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Variable Allowance (₹)
                </label>
                <input
                  type="number"
                  placeholder="0"
                  value={payslipData.variableAllowance}
                  onChange={(e) =>
                    setPayslipData({
                      ...payslipData,
                      variableAllowance: e.target.value,
                    })
                  }
                  className="w-full h-10 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all"
                />
              </div>
            </div>
          )}

          {/* FOOTER */}
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-200 mt-6">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-semibold hover:bg-slate-50 transition-colors shadow-xs"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleGenerate}
              disabled={!selectedMember || submitting}
              className="px-5 py-2 bg-green-600 text-white rounded-lg text-sm font-semibold hover:bg-green-700 transition-colors shadow-sm disabled:opacity-50 flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" /> {submitting ? "Generating..." : "Add Payslip"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GeneratePayslipModal;

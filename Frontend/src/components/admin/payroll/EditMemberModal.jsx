import React, { useState, useEffect } from "react";
import axios from "../../../axiosConfig";
import { X, User, DollarSign, Check } from "lucide-react";

import { invalidateCache } from "../../../utils/apiCache";

const EditMemberModal = ({ isOpen, onClose, onMemberUpdated, member }) => {
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    employeeCode: "",
    pan: "",
    uan: "",
    doj: "",
    gender: "Male",
    bank: "",
    accountNumber: "",
    annualCTC: 0,
    pfMode: "cap",
    basicSalary: 0,
    houseRentAllowance: 0,
    specialAllowance: 0,
    employerPF: 0,
    employeePF: 0,
    professionalTax: 0,
    incomeTax: 0,
  });

  useEffect(() => {
    if (member) {
      let formattedDoj = "";
      if (member.doj) {
        const d = new Date(member.doj);
        if (!isNaN(d.getTime())) {
          formattedDoj = d.toISOString().split("T")[0];
        }
      }
      setFormData({
        employeeCode: member.employeeCode || "",
        pan: member.pan || "",
        uan: member.uan || "",
        doj: formattedDoj,
        gender: member.gender || "Male",
        bank: member.bank || "",
        accountNumber: member.accountNumber || "",
        annualCTC: member.annualCTC || 0,
        pfMode: member.pfMode === "full_basic" ? "full_basic" : "cap",
        basicSalary: member.basicSalary || member.baseSalary || 0,
        houseRentAllowance: member.houseRentAllowance || 0,
        specialAllowance: member.specialAllowance || 0,
        employerPF: member.employerPF || 0,
        employeePF: member.employeePF || 0,
        professionalTax: member.professionalTax || 0,
        incomeTax: member.incomeTax || 0,
      });
    }
  }, [member]);

  const handleSave = () => {
    if (submitting || !member?._id) return;
    setSubmitting(true);
    const basic = Number(formData.basicSalary) || 0;
    const hra = Number(formData.houseRentAllowance) || 0;
    const special = Number(formData.specialAllowance) || 0;
    const empPF = Number(formData.employerPF) || 0;
    const eePF = Number(formData.employeePF) || 0;
    const pt = Number(formData.professionalTax) || 0;
    const it = Number(formData.incomeTax) || 0;
    const gross = basic + hra + special;
    const monthlyGrossCTC = gross + empPF;
    const annualCTC = Number(formData.annualCTC) || monthlyGrossCTC * 12;
    const netSalary = Math.max(0, gross - (eePF + pt + it));

    const updatedMember = {
      ...formData,
      annualCTC,
      monthlyGrossCTC,
      grossMonthlySalary: gross,
      annualNetSalary: netSalary * 12,
      pfMode: formData.pfMode === "full_basic" ? "full_basic" : "cap",
      basicSalary: basic,
      houseRentAllowance: hra,
      specialAllowance: special,
      employerPF: empPF,
      employeePF: eePF,
      professionalTax: pt,
      incomeTax: it,
      netSalary,
    };
    axios
      .put(`/payroll/members/${member._id}`, updatedMember)
      .then(() => {
        invalidateCache("payroll:members");
        onMemberUpdated();
        onClose();
      })
      .catch((err) => {
        console.error(err);
        alert(err.response?.data?.message || "Failed to update payroll member");
      })
      .finally(() => {
        setSubmitting(false);
      });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 sm:p-6 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-200 my-auto">
        {/* HEADER */}
        <div className="flex justify-between items-center px-6 py-4 border-b border-slate-200 bg-slate-50/50 shrink-0">
          <div>
            <h2 className="text-xl font-bold text-slate-800">
              Edit Payroll Member — {member?.name || ""}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">Update staff payroll details and salary structure</p>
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
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          <div className="bg-slate-50/70 p-5 rounded-xl border border-slate-200/80 space-y-4">
            <h3 className="text-xs font-semibold text-indigo-700 uppercase tracking-wider flex items-center gap-2 border-b border-slate-200/60 pb-2">
              <User className="w-4 h-4 text-indigo-500" /> Employee Details
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Employee Code
                </label>
                <input
                  type="text"
                  placeholder="e.g. EMP-101"
                  value={formData.employeeCode}
                  onChange={(e) =>
                    setFormData({ ...formData, employeeCode: e.target.value })
                  }
                  className="w-full h-10 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all placeholder:text-slate-400"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Date of Joining
                </label>
                <input
                  type="date"
                  value={formData.doj}
                  onChange={(e) =>
                    setFormData({ ...formData, doj: e.target.value })
                  }
                  className="w-full h-10 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  PAN Number
                </label>
                <input
                  type="text"
                  placeholder="ABCDE1234F"
                  value={formData.pan}
                  onChange={(e) =>
                    setFormData({ ...formData, pan: e.target.value })
                  }
                  className="w-full h-10 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all placeholder:text-slate-400"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  UAN Number
                </label>
                <input
                  type="text"
                  placeholder="100123456789"
                  value={formData.uan}
                  onChange={(e) =>
                    setFormData({ ...formData, uan: e.target.value })
                  }
                  className="w-full h-10 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all placeholder:text-slate-400"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Gender
                </label>
                <select
                  value={formData.gender}
                  onChange={(e) =>
                    setFormData({ ...formData, gender: e.target.value })
                  }
                  className="w-full h-10 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all"
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Bank Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. HDFC Bank"
                  value={formData.bank}
                  onChange={(e) =>
                    setFormData({ ...formData, bank: e.target.value })
                  }
                  className="w-full h-10 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all placeholder:text-slate-400"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Account Number
                </label>
                <input
                  type="text"
                  placeholder="5010023456789"
                  value={formData.accountNumber}
                  onChange={(e) =>
                    setFormData({ ...formData, accountNumber: e.target.value })
                  }
                  className="w-full h-10 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all placeholder:text-slate-400"
                />
              </div>
            </div>
          </div>

          <div className="bg-slate-50/70 p-5 rounded-xl border border-slate-200/80 space-y-4">
            <h3 className="text-xs font-semibold text-purple-700 uppercase tracking-wider flex items-center gap-2 border-b border-slate-200/60 pb-2">
              <DollarSign className="w-4 h-4 text-purple-500" /> Salary & Tax Structure (₹)
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Annual CTC (₹)
                </label>
                <input
                  type="number"
                  placeholder="450000"
                  value={formData.annualCTC}
                  onChange={(e) =>
                    setFormData({ ...formData, annualCTC: e.target.value })
                  }
                  className="w-full h-10 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Basic Salary
                </label>
                <input
                  type="number"
                  placeholder="0"
                  value={formData.basicSalary}
                  onChange={(e) =>
                    setFormData({ ...formData, basicSalary: e.target.value })
                  }
                  className="w-full h-10 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  HRA
                </label>
                <input
                  type="number"
                  placeholder="0"
                  value={formData.houseRentAllowance}
                  onChange={(e) =>
                    setFormData({ ...formData, houseRentAllowance: e.target.value })
                  }
                  className="w-full h-10 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Special / Conveyance Allowance
                </label>
                <input
                  type="number"
                  placeholder="0"
                  value={formData.specialAllowance}
                  onChange={(e) =>
                    setFormData({ ...formData, specialAllowance: e.target.value })
                  }
                  className="w-full h-10 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Employer PF
                </label>
                <input
                  type="number"
                  placeholder="0"
                  value={formData.employerPF}
                  onChange={(e) =>
                    setFormData({ ...formData, employerPF: e.target.value })
                  }
                  className="w-full h-10 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  PF Calculation Mode
                </label>
                <select
                  value={formData.pfMode}
                  onChange={(e) =>
                    setFormData({ ...formData, pfMode: e.target.value })
                  }
                  className="w-full h-10 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all"
                >
                  <option value="cap">Statutory Cap (₹1,800/mo)</option>
                  <option value="full_basic">12% of Full Basic</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Employee PF
                </label>
                <input
                  type="number"
                  placeholder="0"
                  value={formData.employeePF}
                  onChange={(e) =>
                    setFormData({ ...formData, employeePF: e.target.value })
                  }
                  className="w-full h-10 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Professional Tax
                </label>
                <input
                  type="number"
                  placeholder="0"
                  value={formData.professionalTax}
                  onChange={(e) =>
                    setFormData({ ...formData, professionalTax: e.target.value })
                  }
                  className="w-full h-10 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Income Tax
                </label>
                <input
                  type="number"
                  placeholder="0"
                  value={formData.incomeTax}
                  onChange={(e) =>
                    setFormData({ ...formData, incomeTax: e.target.value })
                  }
                  className="w-full h-10 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all"
                />
              </div>
            </div>
          </div>
        </div>

        {/* FOOTER */}
        <div className="flex justify-end gap-3 px-6 py-4 border-t border-slate-200 bg-slate-50/50 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-semibold hover:bg-slate-50 transition-colors shadow-xs"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={submitting}
            className="px-5 py-2 bg-indigo-600 text-white rounded-lg text-sm font-semibold hover:bg-indigo-700 transition-colors shadow-sm disabled:opacity-50 flex items-center gap-1.5"
          >
            <Check className="w-4 h-4" /> {submitting ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default EditMemberModal;

import React, { useState, useEffect } from "react";
import axios from "../../../axiosConfig";
import { X, User, DollarSign, Check } from "lucide-react";

import { invalidateCache } from "../../../utils/apiCache";

const INITIAL_FORM_DATA = {
  employeeCode: "",
  pan: "",
  uan: "",
  doj: "",
  gender: "Male",
  bank: "",
  accountNumber: "",
  basicSalary: 0,
  houseRentAllowance: 0,
  employeePF: 0,
  professionalTax: 0,
  incomeTax: 0,
};

const AddMemberModal = ({ isOpen, onClose, onMemberAdded }) => {
  const [admins, setAdmins] = useState([]);
  const [selectedAdmin, setSelectedAdmin] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState(INITIAL_FORM_DATA);

  useEffect(() => {
    if (isOpen) {
      setSelectedAdmin("");
      setFormData(INITIAL_FORM_DATA);
      axios
        .get("/payroll/admins-not-in-payroll")
        .then((res) => setAdmins(Array.isArray(res.data) ? res.data : []))
        .catch((err) => console.error(err));
    }
  }, [isOpen]);

  const handleSave = () => {
    if (submitting) return;
    const selectedAdminData = admins.find(
      (admin) => admin._id === selectedAdmin,
    );
    if (!selectedAdminData) return;

    setSubmitting(true);
    const newMemberData = {
      adminId: selectedAdmin,
      name: selectedAdminData.name,
      ...formData,
      basicSalary: Number(formData.basicSalary) || 0,
      houseRentAllowance: Number(formData.houseRentAllowance) || 0,
      employeePF: Number(formData.employeePF) || 0,
      professionalTax: Number(formData.professionalTax) || 0,
      incomeTax: Number(formData.incomeTax) || 0,
    };
    axios
      .post("/payroll/members", newMemberData)
      .then(() => {
        invalidateCache("payroll:members");
        setSelectedAdmin("");
        setFormData(INITIAL_FORM_DATA);
        onMemberAdded();
        onClose();
      })
      .catch((err) => {
        console.error(err);
        alert(err.response?.data?.message || "Failed to add payroll member");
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
            <h2 className="text-xl font-bold text-slate-800">Add Payroll Member</h2>
            <p className="text-xs text-slate-500 mt-0.5">Register a staff member into the payroll system</p>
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
              <div className="sm:col-span-2">
                <label htmlFor="payroll-admin" className="text-xs font-semibold text-slate-700 block mb-1">
                  Select Staff Member <span className="text-red-500">*</span>
                </label>
                <select
                  id="payroll-admin"
                  value={selectedAdmin}
                  onChange={(e) => setSelectedAdmin(e.target.value)}
                  className="w-full h-10 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all"
                >
                  <option value="">Select an Admin</option>
                  {admins.map((admin) => (
                    <option key={admin._id} value={admin._id}>
                      {admin.name} ({admin.email})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="employee-code" className="text-xs font-semibold text-slate-700 block mb-1">
                  Employee Code
                </label>
                <input
                  id="employee-code"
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
                <label htmlFor="date-of-joining" className="text-xs font-semibold text-slate-700 block mb-1">
                  Date of Joining
                </label>
                <input
                  id="date-of-joining"
                  type="date"
                  value={formData.doj}
                  onChange={(e) =>
                    setFormData({ ...formData, doj: e.target.value })
                  }
                  className="w-full h-10 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all"
                />
              </div>

              <div>
                <label htmlFor="pan" className="text-xs font-semibold text-slate-700 block mb-1">
                  PAN Number
                </label>
                <input
                  id="pan"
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
                <label htmlFor="uan" className="text-xs font-semibold text-slate-700 block mb-1">
                  UAN Number
                </label>
                <input
                  id="uan"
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
                <label htmlFor="gender" className="text-xs font-semibold text-slate-700 block mb-1">
                  Gender
                </label>
                <select
                  id="gender"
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
                <label htmlFor="bank-name" className="text-xs font-semibold text-slate-700 block mb-1">
                  Bank Name
                </label>
                <input
                  id="bank-name"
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
                <label htmlFor="account-number" className="text-xs font-semibold text-slate-700 block mb-1">
                  Account Number
                </label>
                <input
                  id="account-number"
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
                <label htmlFor="basic-salary" className="text-xs font-semibold text-slate-700 block mb-1">
                  Basic Salary
                </label>
                <input
                  id="basic-salary"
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
                <label htmlFor="house-rent-allowance" className="text-xs font-semibold text-slate-700 block mb-1">
                  HRA
                </label>
                <input
                  id="house-rent-allowance"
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
                <label htmlFor="employee-pf" className="text-xs font-semibold text-slate-700 block mb-1">
                  Employee PF
                </label>
                <input
                  id="employee-pf"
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
                <label htmlFor="professional-tax" className="text-xs font-semibold text-slate-700 block mb-1">
                  Professional Tax
                </label>
                <input
                  id="professional-tax"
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
                <label htmlFor="income-tax" className="text-xs font-semibold text-slate-700 block mb-1">
                  Income Tax
                </label>
                <input
                  id="income-tax"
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
            disabled={!selectedAdmin || submitting}
            className="px-5 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition-colors shadow-sm disabled:opacity-50 flex items-center gap-1.5"
          >
            <Check className="w-4 h-4" /> {submitting ? "Saving..." : "Save Member"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default AddMemberModal;

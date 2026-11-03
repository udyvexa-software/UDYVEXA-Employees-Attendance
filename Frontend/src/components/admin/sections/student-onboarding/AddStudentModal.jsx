import React, { useState, useEffect } from "react";
import { X, UserPlus, AlertCircle, CheckCircle, Loader2 } from "lucide-react";

export default function AddStudentModal({
  isOpen,
  onClose,
  onStudentSaved,
  editingStudent = null,
}) {
  const [formData, setFormData] = useState({
    student_name: "",
    mobile_number: "",
    email: "",
    admission_date: new Date().toISOString().split("T")[0],
  });

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState("");

  useEffect(() => {
    if (editingStudent) {
      setFormData({
        student_name: editingStudent.student_name || "",
        mobile_number: editingStudent.mobile_number || "",
        email: editingStudent.email || "",
        admission_date: editingStudent.admission_date || new Date().toISOString().split("T")[0],
      });
    } else {
      setFormData({
        student_name: "",
        mobile_number: "",
        email: "",
        admission_date: new Date().toISOString().split("T")[0],
      });
    }
    setErrors({});
    setServerError("");
  }, [editingStudent, isOpen]);

  if (!isOpen) return null;

  const validate = () => {
    const newErrors = {};

    // 1. Student Name (Required)
    if (!formData.student_name.trim()) {
      newErrors.student_name = "Student Name is required";
    }

    // 2. Mobile Number (Required, 10-digit Indian mobile starting with 6-9)
    let cleanMobile = formData.mobile_number.trim().replace(/[\s-]/g, "");
    if (cleanMobile.startsWith("+91")) cleanMobile = cleanMobile.slice(3);
    else if (cleanMobile.length > 10 && cleanMobile.startsWith("91")) cleanMobile = cleanMobile.slice(2);
    else if (cleanMobile.length > 10 && cleanMobile.startsWith("0")) cleanMobile = cleanMobile.slice(1);

    if (!cleanMobile) {
      newErrors.mobile_number = "Mobile Number is required";
    } else if (!/^[6-9]\d{9}$/.test(cleanMobile)) {
      newErrors.mobile_number = "Enter a valid 10-digit Indian mobile number (e.g. 9876543210)";
    }

    // 3. Email (OPTIONAL - validate format only if provided)
    const cleanEmail = formData.email.trim();
    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      newErrors.email = "Enter a valid email address format (e.g. student@example.com)";
    }

    // 4. Admission Date (Required)
    if (!formData.admission_date) {
      newErrors.admission_date = "Admission Date is required";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError("");

    if (!validate()) return;

    setLoading(true);
    try {
      let cleanMobile = formData.mobile_number.trim().replace(/[\s-]/g, "");
      if (cleanMobile.startsWith("+91")) cleanMobile = cleanMobile.slice(3);
      else if (cleanMobile.length > 10 && cleanMobile.startsWith("91")) cleanMobile = cleanMobile.slice(2);
      else if (cleanMobile.length > 10 && cleanMobile.startsWith("0")) cleanMobile = cleanMobile.slice(1);
      const cleanEmail = formData.email.trim();
      const payload = {
        student_name: formData.student_name.trim(),
        mobile_number: cleanMobile,
        email: cleanEmail ? cleanEmail.toLowerCase() : null, // null if empty
        admission_date: formData.admission_date,
      };

      await onStudentSaved(payload, editingStudent?.id);
      onClose();
    } catch (err) {
      const errMsg =
        err.response?.data?.message ||
        err.message ||
        "Failed to save student record";
      setServerError(errMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-indigo-50/40">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-xs">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                {editingStudent ? "Edit Student Details" : "Add New Student"}
              </h3>
              <p className="text-xs text-slate-500 font-medium">
                {editingStudent
                  ? `Update details for ${editingStudent.student_id || "Student"}`
                  : "Enter student details to register manually"}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition cursor-pointer"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 sm:p-6 overflow-y-auto space-y-4">
          {serverError && (
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
              <div className="flex-1 font-medium">{serverError}</div>
            </div>
          )}

          {/* Student Name */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Student Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="student_name"
              placeholder="e.g. Aarav Sharma"
              value={formData.student_name}
              onChange={(e) => {
                setFormData({ ...formData, student_name: e.target.value });
                if (errors.student_name) setErrors({ ...errors, student_name: "" });
              }}
              className={`w-full px-3.5 py-2.5 text-sm rounded-xl border bg-white outline-none transition ${
                errors.student_name
                  ? "border-red-400 focus:ring-2 focus:ring-red-100"
                  : "border-slate-300 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100"
              }`}
            />
            {errors.student_name && (
              <p className="text-red-500 text-xs mt-1 font-medium">{errors.student_name}</p>
            )}
          </div>

          {/* Mobile Number */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Mobile Number (10 Digits) <span className="text-red-500">*</span>
            </label>
            <div className="relative flex items-center">
              <span className="absolute left-3 text-xs font-bold text-slate-400 select-none">
                +91
              </span>
              <input
                type="tel"
                name="mobile_number"
                maxLength={10}
                placeholder="9876543210"
                value={formData.mobile_number}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, "");
                  setFormData({ ...formData, mobile_number: val });
                  if (errors.mobile_number) setErrors({ ...errors, mobile_number: "" });
                }}
                className={`w-full pl-11 pr-3.5 py-2.5 text-sm rounded-xl border bg-white outline-none transition font-mono ${
                  errors.mobile_number
                    ? "border-red-400 focus:ring-2 focus:ring-red-100"
                    : "border-slate-300 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100"
                }`}
              />
            </div>
            {errors.mobile_number && (
              <p className="text-red-500 text-xs mt-1 font-medium">{errors.mobile_number}</p>
            )}
          </div>

          {/* Email Address (OPTIONAL) */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Email Address <span className="text-slate-400 font-normal text-xs">(Optional)</span>
              </label>
            </div>
            <input
              type="email"
              name="email"
              placeholder="e.g. student@example.com (optional)"
              value={formData.email}
              onChange={(e) => {
                setFormData({ ...formData, email: e.target.value });
                if (errors.email) setErrors({ ...errors, email: "" });
              }}
              className={`w-full px-3.5 py-2.5 text-sm rounded-xl border bg-white outline-none transition ${
                errors.email
                  ? "border-red-400 focus:ring-2 focus:ring-red-100"
                  : "border-slate-300 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100"
              }`}
            />
            {errors.email && (
              <p className="text-red-500 text-xs mt-1 font-medium">{errors.email}</p>
            )}
          </div>

          {/* Admission Date */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Admission Date <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              name="admission_date"
              value={formData.admission_date}
              onChange={(e) => {
                setFormData({ ...formData, admission_date: e.target.value });
                if (errors.admission_date) setErrors({ ...errors, admission_date: "" });
              }}
              className={`w-full px-3.5 py-2.5 text-sm rounded-xl border bg-white outline-none transition ${
                errors.admission_date
                  ? "border-red-400 focus:ring-2 focus:ring-red-100"
                  : "border-slate-300 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100"
              }`}
            />
            {errors.admission_date && (
              <p className="text-red-500 text-xs mt-1 font-medium">{errors.admission_date}</p>
            )}
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md shadow-indigo-200 transition disabled:opacity-50 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <CheckCircle className="w-4 h-4" />
                  {editingStudent ? "Update Student" : "Save Student"}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

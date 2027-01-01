import React, { useState, useEffect, useMemo, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import axios from "../../../axiosConfig";
import {
  X,
  UserCheck,
  Landmark,
  Wallet,
  Search,
  Check,
  ChevronRight,
  ChevronLeft,
  Calendar,
  Hash,
  ShieldCheck,
  Eye,
  EyeOff,
  AlertCircle,
  Building2,
  CreditCard,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { invalidateCache } from "../../../utils/apiCache";

const INITIAL_FORM_DATA = {
  employeeCode: "",
  pan: "",
  uan: "",
  doj: "",
  gender: "Male",
  bank: "",
  accountNumber: "",
  annualCTC: "",
  pfMode: "cap",
  basicSalary: "",
  houseRentAllowance: "",
  specialAllowance: "",
  employerPF: "",
  employeePF: "",
  professionalTax: "",
  incomeTax: "",
};

const QUICK_CTC_PACKAGES = [
  { label: "3.6 LPA", amount: 360000 },
  { label: "4.5 LPA", amount: 450000 },
  { label: "6.0 LPA", amount: 600000 },
];

const STEPS = [
  { id: 0, key: "identity", label: "Staff & Identity", shortLabel: "Identity", icon: UserCheck },
  { id: 1, key: "statutory", label: "Statutory & Bank", shortLabel: "Statutory", icon: Landmark },
  { id: 2, key: "compensation", label: "Compensation & Tax", shortLabel: "Compensation", icon: Wallet },
];

const GENDER_OPTIONS = ["Male", "Female", "Other"];

const QUICK_BANKS = ["HDFC Bank", "ICICI Bank", "State Bank of India", "Axis Bank", "Kotak Mahindra"];

const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]$/;

const formatINR = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

const maskAccount = (acc) => {
  const clean = String(acc || "").trim();
  if (!clean) return "Not linked";
  if (clean.length <= 4) return clean;
  return `${"•".repeat(Math.max(4, clean.length - 4))}${clean.slice(-4)}`;
};

const getInitials = (name) => {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase();
};

const CurrencyField = ({
  id,
  label,
  value,
  onChange,
  accent = "sky",
  hint,
  presets = [],
}) => {
  const ringClass =
    accent === "emerald"
      ? "focus-within:border-emerald-500 focus-within:ring-emerald-500/15"
      : accent === "rose"
        ? "focus-within:border-rose-500 focus-within:ring-rose-500/15"
        : "focus-within:border-[#018ffc] focus-within:ring-[#018ffc]/15";

  return (
    <div className="flex flex-col min-w-0">
      <label
        htmlFor={id}
        title={label}
        className="block text-xs font-semibold text-slate-700 leading-5 truncate mb-1.5"
      >
        {label}
      </label>

      <div
        className={`flex items-center h-11 bg-white border border-slate-200 rounded-xl overflow-hidden transition-all focus-within:ring-4 ${ringClass}`}
      >
        <span className="px-3.5 h-full flex items-center bg-slate-50 border-r border-slate-200 text-slate-500 text-sm font-semibold select-none shrink-0">
          ₹
        </span>
        <input
          id={id}
          type="number"
          min="0"
          step="1"
          inputMode="numeric"
          placeholder="0"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full h-full px-3 text-sm font-semibold text-slate-900 tabular-nums outline-none bg-transparent placeholder:text-slate-300"
        />
      </div>

      {presets.length > 0 && (
        <div className="flex items-center gap-1.5 flex-wrap mt-2">
          {presets.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={preset.onApply}
              className="px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap rounded-md bg-white hover:bg-sky-50 text-slate-600 hover:text-[#005bb5] border border-slate-200/90 hover:border-sky-200 transition-colors cursor-pointer shadow-2xs"
            >
              {preset.label}
            </button>
          ))}
        </div>
      )}

      {hint && <p className="text-[11px] text-slate-400 mt-1.5">{hint}</p>}
    </div>
  );
};

const AddMemberModal = ({ isOpen, onClose, onMemberAdded }) => {
  const [admins, setAdmins] = useState([]);
  const [loadingAdmins, setLoadingAdmins] = useState(false);
  const [adminsError, setAdminsError] = useState("");
  const [selectedAdmin, setSelectedAdmin] = useState("");
  const [staffQuery, setStaffQuery] = useState("");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [activeStep, setActiveStep] = useState(0);
  const [showAccountNumber, setShowAccountNumber] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [formData, setFormData] = useState(INITIAL_FORM_DATA);

  const comboboxRef = useRef(null);

  const fetchAvailableAdmins = () => {
    setLoadingAdmins(true);
    setAdminsError("");
    axios
      .get("/payroll/admins-not-in-payroll")
      .then((res) => setAdmins(Array.isArray(res.data) ? res.data : []))
      .catch((err) => {
        console.error(err);
        setAdminsError(err.response?.data?.message || "Unable to load available staff members.");
      })
      .finally(() => setLoadingAdmins(false));
  };

  useEffect(() => {
    if (!isOpen) return;
    setSelectedAdmin("");
    setStaffQuery("");
    setDropdownOpen(false);
    setActiveStep(0);
    setShowAccountNumber(false);
    setSubmitError("");
    setFormData(INITIAL_FORM_DATA);
    fetchAvailableAdmins();
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !submitting) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, submitting, onClose]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (comboboxRef.current && !comboboxRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selectedAdminData = useMemo(
    () => admins.find((admin) => admin._id === selectedAdmin) || null,
    [admins, selectedAdmin]
  );

  const filteredAdmins = useMemo(() => {
    const q = staffQuery.toLowerCase().trim();
    if (!q) return admins;
    return admins.filter(
      (a) =>
        (a.name || "").toLowerCase().includes(q) ||
        (a.email || "").toLowerCase().includes(q) ||
        (a.employeeId || "").toLowerCase().includes(q)
    );
  }, [admins, staffQuery]);

  const financials = useMemo(() => {
    const basic = Math.max(0, Number(formData.basicSalary) || 0);
    const hra = Math.max(0, Number(formData.houseRentAllowance) || 0);
    const special = Math.max(0, Number(formData.specialAllowance) || 0);
    const employerPF = Math.max(0, Number(formData.employerPF) || 0);
    const pf = Math.max(0, Number(formData.employeePF) || 0);
    const pt = Math.max(0, Number(formData.professionalTax) || 0);
    const it = Math.max(0, Number(formData.incomeTax) || 0);

    const gross = basic + hra + special; // Gross Monthly Salary (A)
    const computedMonthlyCTC = gross + employerPF; // A + B
    const enteredAnnualCTC = Math.max(0, Number(formData.annualCTC) || 0);
    const annualCTC = enteredAnnualCTC > 0 ? enteredAnnualCTC : computedMonthlyCTC * 12;
    const monthlyGrossCTC = Math.round(annualCTC / 12);
    const totalDeductions = pf + pt + it; // Total Deductions (C)
    const net = Math.max(0, gross - totalDeductions); // Monthly Net In-Hand (A - C)
    const annualGross = gross * 12;
    const annualNet = net * 12;
    const balanceRemaining = Math.round(monthlyGrossCTC - (basic + hra + employerPF));
    const ctcMismatch =
      enteredAnnualCTC > 0 && Math.abs(computedMonthlyCTC - monthlyGrossCTC) > 1;
    const totalFlow = gross + totalDeductions;
    const takeHomeRatio = gross > 0 ? Math.min(100, Math.round((net / gross) * 100)) : 0;
    const deductionBarPct = totalFlow > 0 ? Math.round((totalDeductions / totalFlow) * 100) : 0;

    return {
      basic,
      hra,
      special,
      employerPF,
      pf,
      pt,
      it,
      gross,
      computedMonthlyCTC,
      enteredAnnualCTC,
      annualCTC,
      monthlyGrossCTC,
      totalDeductions,
      net,
      annualGross,
      annualNet,
      balanceRemaining,
      ctcMismatch,
      takeHomeRatio,
      deductionBarPct,
    };
  }, [formData]);

  const applyCTCBreakup = (annualAmount, mode = formData.pfMode || "cap") => {
    const cleanAnnual = Math.max(0, Number(annualAmount) || 0);
    const monthlyCTC = cleanAnnual / 12;
    const basic = Math.round(monthlyCTC * 0.5);
    const hra = Math.round(basic * 0.4); // 40% non-metro standard (Hyderabad)
    const pfValue =
      mode === "full_basic"
        ? Math.round(basic * 0.12)
        : Math.min(1800, Math.round(basic * 0.12));
    const special = Math.max(0, Math.round(monthlyCTC - basic - hra - pfValue));
    const gross = basic + hra + special;
    const pt = gross > 20000 ? 200 : 0; // Telangana slab

    if (submitError) setSubmitError("");
    setFormData((prev) => ({
      ...prev,
      annualCTC: String(cleanAnnual),
      pfMode: mode,
      basicSalary: String(basic),
      houseRentAllowance: String(hra),
      specialAllowance: String(special),
      employerPF: String(pfValue),
      employeePF: String(pfValue),
      professionalTax: String(pt),
      incomeTax: prev.incomeTax !== "" ? prev.incomeTax : "0",
    }));
  };

  const handlePfModeChange = (mode) => {
    const basic = Math.max(0, Number(formData.basicSalary) || 0);
    const nextPF =
      basic > 0
        ? mode === "full_basic"
          ? Math.round(basic * 0.12)
          : Math.min(1800, Math.round(basic * 0.12))
        : 0;
    const enteredMonthlyCTC = (Math.max(0, Number(formData.annualCTC) || 0)) / 12;
    const hra = Math.max(0, Number(formData.houseRentAllowance) || 0);
    const nextSpecial =
      enteredMonthlyCTC > 0 && basic > 0
        ? Math.max(0, Math.round(enteredMonthlyCTC - basic - hra - nextPF))
        : formData.specialAllowance;
    const nextGross = basic + hra + Number(nextSpecial || 0);

    setFormData((prev) => ({
      ...prev,
      pfMode: mode,
      ...(basic > 0
        ? {
            employerPF: String(nextPF),
            employeePF: String(nextPF),
            specialAllowance: String(nextSpecial),
            professionalTax: String(nextGross > 20000 ? 200 : 0),
          }
        : {}),
    }));
  };

  const panValid = PAN_REGEX.test(formData.pan.trim());
  const uanDigits = formData.uan.replace(/\D/g, "");
  const uanValid = uanDigits.length === 12;

  const readinessChecks = [
    { label: "Staff profile linked", done: Boolean(selectedAdminData) },
    { label: "Employee code & DOJ", done: Boolean(formData.employeeCode.trim() && formData.doj) },
    { label: "Statutory IDs (PAN / UAN)", done: Boolean(panValid || uanValid) },
    { label: "Bank payout details", done: Boolean(formData.bank.trim() && formData.accountNumber.trim()) },
    { label: "Salary structure configured", done: financials.gross > 0 },
  ];

  const updateField = (key, value) => {
    if (submitError) setSubmitError("");
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  const handleNextStep = () => {
    if (activeStep === 0 && !selectedAdminData) {
      setSubmitError("Please select a staff member to enroll before continuing.");
      setDropdownOpen(true);
      return;
    }
    setSubmitError("");
    setActiveStep((prev) => Math.min(STEPS.length - 1, prev + 1));
  };

  const handleSave = () => {
    if (submitting) return;
    if (!selectedAdminData) {
      setActiveStep(0);
      setSubmitError("Select a staff member before enrolling into payroll.");
      return;
    }
    if (formData.pan.trim() && !panValid) {
      setActiveStep(1);
      setSubmitError("PAN Number must match the 10-character format (e.g. ABCDE1234F).");
      return;
    }
    if (uanDigits.length > 0 && !uanValid) {
      setActiveStep(1);
      setSubmitError("UAN Number must be exactly 12 digits.");
      return;
    }

    setSubmitError("");
    setSubmitting(true);

    const newMemberData = {
      adminId: selectedAdmin,
      name: selectedAdminData.name,
      ...formData,
      pan: formData.pan.trim().toUpperCase(),
      uan: uanDigits,
      annualCTC: financials.annualCTC,
      monthlyGrossCTC: financials.computedMonthlyCTC || financials.monthlyGrossCTC,
      grossMonthlySalary: financials.gross,
      annualNetSalary: financials.annualNet,
      pfMode: formData.pfMode === "full_basic" ? "full_basic" : "cap",
      basicSalary: financials.basic,
      houseRentAllowance: financials.hra,
      specialAllowance: financials.special,
      employerPF: financials.employerPF,
      employeePF: financials.pf,
      professionalTax: financials.pt,
      incomeTax: financials.it,
      netSalary: financials.net,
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
        setSubmitError(err.response?.data?.message || "Failed to add payroll member.");
      })
      .finally(() => {
        setSubmitting(false);
      });
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !submitting && onClose()}
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm"
          />

          {/* Split-Pane Studio Container */}
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="enroll-payroll-title"
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="relative z-10 w-full max-w-5xl bg-white rounded-3xl shadow-2xl border border-slate-200/80 overflow-hidden flex flex-col lg:flex-row max-h-[92vh] lg:h-[min(88vh,720px)] my-auto"
          >
            {/* LEFT PANE: Interactive Form Studio */}
            <div className="flex-1 flex flex-col min-w-0 bg-white overflow-hidden">
              {/* Studio Header + Stepper */}
              <div className="px-5 sm:px-7 pt-5 pb-4 border-b border-slate-200/80 bg-slate-50/60 shrink-0 space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2
                      id="enroll-payroll-title"
                      className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight"
                    >
                      Enroll Payroll Member
                    </h2>
                  </div>

                  <button
                    type="button"
                    onClick={onClose}
                    disabled={submitting}
                    aria-label="Close modal"
                    className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-xl transition-colors cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* 3-Step Segmented Navigation */}
                <div className="grid grid-cols-3 gap-2">
                  {STEPS.map((step) => {
                    const Icon = step.icon;
                    const isActive = activeStep === step.id;
                    const isCompleted =
                      (step.id === 0 && Boolean(selectedAdminData)) ||
                      (step.id === 1 && Boolean(formData.bank.trim() || panValid || uanValid)) ||
                      (step.id === 2 && financials.gross > 0);

                    return (
                      <button
                        key={step.key}
                        type="button"
                        onClick={() => {
                          setSubmitError("");
                          setActiveStep(step.id);
                        }}
                        className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                          isActive
                            ? "bg-white border-[#018ffc] shadow-sm ring-2 ring-[#018ffc]/15"
                            : "bg-white/60 border-slate-200/80 hover:bg-white hover:border-slate-300"
                        }`}
                      >
                        <div
                          className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 text-xs font-bold transition-colors ${
                            isActive
                              ? "bg-[#018ffc] text-white"
                              : isCompleted
                                ? "bg-emerald-50 text-emerald-600 border border-emerald-200"
                                : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          {isCompleted && !isActive ? (
                            <Check className="w-3.5 h-3.5" />
                          ) : (
                            <Icon className="w-3.5 h-3.5" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                            Step 0{step.id + 1}
                          </span>
                          <span
                            className={`block text-xs font-bold truncate ${
                              isActive ? "text-slate-900" : "text-slate-600"
                            }`}
                          >
                            <span className="hidden sm:inline">{step.label}</span>
                            <span className="sm:hidden">{step.shortLabel}</span>
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Scrollable Step Canvas */}
              <div className="flex-1 overflow-y-auto px-5 sm:px-7 py-5 space-y-5">
                {/* Inline Error Banner */}
                <AnimatePresence>
                  {submitError && (
                    <motion.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      className="flex items-start justify-between gap-3 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium"
                    >
                      <div className="flex items-start gap-2.5">
                        <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                        <span>{submitError}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSubmitError("")}
                        className="text-rose-400 hover:text-rose-700 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* STEP 1: STAFF & IDENTITY */}
                {activeStep === 0 && (
                  <div className="space-y-5">
                    {/* Searchable Staff Directory Picker */}
                    <div className="space-y-2" ref={comboboxRef}>
                      <div className="flex items-center justify-between">
                        <label
                          htmlFor="staff-search-input"
                          className="text-xs font-semibold text-slate-700"
                        >
                          Staff Directory Member <span className="text-rose-500">*</span>
                        </label>
                        {admins.length > 0 && (
                          <span className="text-[11px] font-medium text-slate-400">
                            {admins.length} eligible
                          </span>
                        )}
                      </div>

                      {selectedAdminData ? (
                        <div className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-sky-50/70 border border-sky-200">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#018ffc] to-[#005bb5] text-white font-bold text-sm flex items-center justify-center shrink-0 shadow-sm">
                              {getInitials(selectedAdminData.name)}
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-slate-900 truncate">
                                {selectedAdminData.name}
                              </p>
                              <p className="text-xs text-slate-500 truncate">
                                {selectedAdminData.employeeId
                                  ? `${selectedAdminData.employeeId} · `
                                  : ""}
                                {selectedAdminData.email}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedAdmin("");
                              setStaffQuery("");
                              setFormData((prev) => ({
                                ...prev,
                                employeeCode: "",
                                doj: "",
                              }));
                              setDropdownOpen(true);
                            }}
                            className="px-3 py-1.5 text-xs font-semibold text-[#005bb5] bg-white border border-sky-200 rounded-lg hover:bg-sky-50 transition-colors shrink-0 cursor-pointer"
                          >
                            Change
                          </button>
                        </div>
                      ) : (
                        <div className="relative">
                          <div className="flex items-center h-11 px-3.5 bg-white border border-slate-200 rounded-xl focus-within:border-[#018ffc] focus-within:ring-4 focus-within:ring-[#018ffc]/15 transition-all">
                            <Search className="w-4 h-4 text-slate-400 shrink-0 mr-2.5" />
                            <input
                              id="staff-search-input"
                              type="text"
                              placeholder={
                                loadingAdmins
                                  ? "Loading directory..."
                                  : "Search by employee name or corporate email..."
                              }
                              value={staffQuery}
                              onFocus={() => setDropdownOpen(true)}
                              onChange={(e) => {
                                setStaffQuery(e.target.value);
                                setDropdownOpen(true);
                              }}
                              className="w-full h-full text-sm text-slate-900 outline-none bg-transparent placeholder:text-slate-400"
                            />
                            {loadingAdmins && (
                              <Loader2 className="w-4 h-4 text-[#018ffc] animate-spin shrink-0" />
                            )}
                          </div>

                          {adminsError && (
                            <div className="mt-2 flex items-center justify-between text-xs text-rose-600 bg-rose-50 px-3 py-2 rounded-lg border border-rose-200">
                              <span>{adminsError}</span>
                              <button
                                type="button"
                                onClick={fetchAvailableAdmins}
                                className="inline-flex items-center gap-1 font-semibold underline cursor-pointer"
                              >
                                <RefreshCw className="w-3 h-3" /> Retry
                              </button>
                            </div>
                          )}

                          {dropdownOpen && !loadingAdmins && !adminsError && (
                            <div className="mt-2 max-h-52 overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-xl divide-y divide-slate-100">
                              {filteredAdmins.length > 0 ? (
                                filteredAdmins.map((admin) => (
                                  <button
                                    key={admin._id}
                                    type="button"
                                    onClick={() => {
                                      const rawDoj = String(admin.doj || "").trim();
                                      let normalizedDoj = "";
                                      if (rawDoj) {
                                        if (/^\d{4}-\d{2}-\d{2}$/.test(rawDoj)) {
                                          normalizedDoj = rawDoj;
                                        } else {
                                          const d = new Date(rawDoj);
                                          if (!isNaN(d.getTime())) {
                                            normalizedDoj = d.toISOString().split("T")[0];
                                          }
                                        }
                                      }
                                      setSelectedAdmin(admin._id);
                                      setFormData((prev) => ({
                                        ...prev,
                                        employeeCode: String(admin.employeeId || "")
                                          .trim()
                                          .toUpperCase(),
                                        doj: normalizedDoj,
                                      }));
                                      setDropdownOpen(false);
                                      setSubmitError("");
                                    }}
                                    className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 hover:bg-sky-50/70 transition-colors text-left cursor-pointer"
                                  >
                                    <div className="flex items-center gap-3 min-w-0">
                                      <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 font-bold text-xs flex items-center justify-center shrink-0">
                                        {getInitials(admin.name)}
                                      </div>
                                      <div className="min-w-0">
                                        <p className="text-sm font-semibold text-slate-900 truncate">
                                          {admin.name}
                                        </p>
                                        <p className="text-xs text-slate-500 truncate">
                                          {admin.employeeId ? `${admin.employeeId} · ` : ""}
                                          {admin.email}
                                        </p>
                                      </div>
                                    </div>
                                    <span className="text-[11px] font-semibold text-[#018ffc] shrink-0">
                                      Select
                                    </span>
                                  </button>
                                ))
                              ) : (
                                <div className="p-4 text-center text-xs text-slate-500">
                                  {admins.length === 0
                                    ? "All existing staff members are already enrolled in payroll."
                                    : "No matching staff members found."}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Employment Metadata Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label
                          htmlFor="employee-code"
                          className="text-xs font-semibold text-slate-700 block"
                        >
                          Employee Code
                        </label>
                        <div className="flex items-center h-11 px-3.5 bg-white border border-slate-200 rounded-xl focus-within:border-[#018ffc] focus-within:ring-4 focus-within:ring-[#018ffc]/15 transition-all">
                          <Hash className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
                          <input
                            id="employee-code"
                            type="text"
                            placeholder="UV-260021"
                            value={formData.employeeCode}
                            onChange={(e) =>
                              updateField("employeeCode", e.target.value.toUpperCase())
                            }
                            className="w-full h-full text-sm font-semibold text-slate-900 tracking-wide outline-none bg-transparent placeholder:text-slate-400 placeholder:font-normal"
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="date-of-joining"
                          className="text-xs font-semibold text-slate-700 block"
                        >
                          Date of Joining
                        </label>
                        <div className="flex items-center h-11 px-3.5 bg-white border border-slate-200 rounded-xl focus-within:border-[#018ffc] focus-within:ring-4 focus-within:ring-[#018ffc]/15 transition-all">
                          <Calendar className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
                          <input
                            id="date-of-joining"
                            type="date"
                            value={formData.doj}
                            onChange={(e) => updateField("doj", e.target.value)}
                            className="w-full h-full text-sm font-medium text-slate-900 outline-none bg-transparent"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Gender Segmented Pill Control */}
                    <div className="space-y-2">
                      <span className="text-xs font-semibold text-slate-700 block">
                        Gender
                      </span>
                      <div className="grid grid-cols-3 gap-2 p-1 bg-slate-100 rounded-xl border border-slate-200/70">
                        {GENDER_OPTIONS.map((option) => {
                          const selected = formData.gender === option;
                          return (
                            <button
                              key={option}
                              type="button"
                              onClick={() => updateField("gender", option)}
                              className={`py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                selected
                                  ? "bg-white text-slate-900 shadow-xs border border-slate-200/80"
                                  : "text-slate-500 hover:text-slate-800"
                              }`}
                            >
                              {option}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {/* STEP 2: STATUTORY & BANKING */}
                {activeStep === 1 && (
                  <div className="space-y-5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* PAN Number */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <label htmlFor="pan" className="text-xs font-semibold text-slate-700">
                            PAN Number
                          </label>
                          {formData.pan && (
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                panValid
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-amber-50 text-amber-700"
                              }`}
                            >
                              {panValid ? "Valid PAN" : "10 chars (ABCDE1234F)"}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center h-11 px-3.5 bg-white border border-slate-200 rounded-xl focus-within:border-[#018ffc] focus-within:ring-4 focus-within:ring-[#018ffc]/15 transition-all">
                          <ShieldCheck className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
                          <input
                            id="pan"
                            type="text"
                            maxLength={10}
                            placeholder="ABCDE1234F"
                            value={formData.pan}
                            onChange={(e) =>
                              updateField(
                                "pan",
                                e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "")
                              )
                            }
                            className="w-full h-full text-sm font-mono font-semibold tracking-wider text-slate-900 outline-none bg-transparent placeholder:text-slate-300"
                          />
                        </div>
                      </div>

                      {/* UAN Number */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <label htmlFor="uan" className="text-xs font-semibold text-slate-700">
                            UAN Number
                          </label>
                          {uanDigits.length > 0 && (
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                uanValid
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-slate-100 text-slate-600"
                              }`}
                            >
                              {uanDigits.length}/12 digits
                            </span>
                          )}
                        </div>
                        <div className="flex items-center h-11 px-3.5 bg-white border border-slate-200 rounded-xl focus-within:border-[#018ffc] focus-within:ring-4 focus-within:ring-[#018ffc]/15 transition-all">
                          <Hash className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
                          <input
                            id="uan"
                            type="text"
                            inputMode="numeric"
                            maxLength={12}
                            placeholder="100123456789"
                            value={formData.uan}
                            onChange={(e) =>
                              updateField("uan", e.target.value.replace(/\D/g, ""))
                            }
                            className="w-full h-full text-sm font-mono font-semibold tracking-wider text-slate-900 outline-none bg-transparent placeholder:text-slate-300"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Bank Name + Quick Chips */}
                    <div className="space-y-2">
                      <label htmlFor="bank-name" className="text-xs font-semibold text-slate-700 block">
                        Disbursement Bank Name
                      </label>
                      <div className="flex items-center h-11 px-3.5 bg-white border border-slate-200 rounded-xl focus-within:border-[#018ffc] focus-within:ring-4 focus-within:ring-[#018ffc]/15 transition-all">
                        <Building2 className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
                        <input
                          id="bank-name"
                          type="text"
                          placeholder="e.g. HDFC Bank"
                          value={formData.bank}
                          onChange={(e) => updateField("bank", e.target.value)}
                          className="w-full h-full text-sm font-medium text-slate-900 outline-none bg-transparent placeholder:text-slate-400"
                        />
                      </div>

                      <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                        <span className="text-[11px] text-slate-400 mr-1">Quick select:</span>
                        {QUICK_BANKS.map((bank) => {
                          const active = formData.bank.toLowerCase() === bank.toLowerCase();
                          return (
                            <button
                              key={bank}
                              type="button"
                              onClick={() => updateField("bank", bank)}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                                active
                                  ? "bg-sky-50 border-[#018ffc] text-[#005bb5]"
                                  : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                              }`}
                            >
                              {bank}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Account Number with Mask Toggle */}
                    <div className="space-y-1.5">
                      <label
                        htmlFor="account-number"
                        className="text-xs font-semibold text-slate-700 block"
                      >
                        Bank Account Number
                      </label>
                      <div className="flex items-center h-11 px-3.5 bg-white border border-slate-200 rounded-xl focus-within:border-[#018ffc] focus-within:ring-4 focus-within:ring-[#018ffc]/15 transition-all">
                        <CreditCard className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
                        <input
                          id="account-number"
                          type={showAccountNumber ? "text" : "password"}
                          inputMode="numeric"
                          placeholder="Enter salary account number"
                          value={formData.accountNumber}
                          onChange={(e) =>
                            updateField("accountNumber", e.target.value.replace(/\s+/g, ""))
                          }
                          className="w-full h-full text-sm font-mono font-semibold tracking-wider text-slate-900 outline-none bg-transparent placeholder:text-slate-300 placeholder:font-sans placeholder:tracking-normal"
                        />
                        <button
                          type="button"
                          onClick={() => setShowAccountNumber((prev) => !prev)}
                          aria-label={showAccountNumber ? "Hide account number" : "Show account number"}
                          className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
                        >
                          {showAccountNumber ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* STEP 3: COMPENSATION & TAX */}
                {activeStep === 2 && (
                  <div className="space-y-4">
                    {/* 1. Annual & Monthly CTC Overview */}
                    <div className="p-4 sm:p-5 rounded-2xl border border-sky-200/80 bg-sky-50/40 space-y-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-sky-200/60">
                        <div className="flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-[#018ffc]" />
                          <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#004494]">
                            1. Annual &amp; Monthly CTC Overview
                          </h3>
                        </div>
                        <span className="text-xs font-bold text-[#005bb5] tabular-nums">
                          Monthly Gross CTC: {formatINR(financials.monthlyGrossCTC)}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                        <CurrencyField
                          id="annual-ctc"
                          label="Annual CTC (Cost to Company)"
                          accent="sky"
                          value={formData.annualCTC}
                          onChange={(val) => updateField("annualCTC", val)}
                          presets={[
                            ...QUICK_CTC_PACKAGES.map((pkg) => ({
                              label: pkg.label,
                              onApply: () => applyCTCBreakup(pkg.amount),
                            })),
                            {
                              label: "Auto-Fill Breakup",
                              onApply: () =>
                                applyCTCBreakup(financials.enteredAnnualCTC || 450000),
                            },
                          ]}
                        />

                        <div className="flex flex-col min-w-0">
                          <span className="block text-xs font-semibold text-slate-700 leading-5 mb-1.5">
                            PF Calculation Mode
                          </span>
                          <div className="grid grid-cols-2 gap-1.5 p-1 h-11 rounded-xl bg-white border border-slate-200">
                            <button
                              type="button"
                              onClick={() => handlePfModeChange("cap")}
                              className={`rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                                formData.pfMode !== "full_basic"
                                  ? "bg-[#018ffc] text-white shadow-xs"
                                  : "text-slate-600 hover:bg-slate-50"
                              }`}
                            >
                              ₹1,800 Cap
                            </button>
                            <button
                              type="button"
                              onClick={() => handlePfModeChange("full_basic")}
                              className={`rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                                formData.pfMode === "full_basic"
                                  ? "bg-[#018ffc] text-white shadow-xs"
                                  : "text-slate-600 hover:bg-slate-50"
                              }`}
                            >
                              12% Full Basic
                            </button>
                          </div>
                          <p className="text-[11px] text-slate-500 mt-2">
                            {formData.pfMode === "full_basic"
                              ? "Applies 12% of full Basic to both Employee & Employer PF."
                              : "Telangana corporate norm: statutory PF cap of ₹1,800/mo each."}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* 2. Detailed Salary Structure (Earnings A + Employer PF B) */}
                    <div className="p-4 sm:p-5 rounded-2xl border border-emerald-200/70 bg-emerald-50/30 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-emerald-200/60">
                        <div className="flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-emerald-500" />
                          <h3 className="text-xs font-extrabold uppercase tracking-wider text-emerald-800">
                            2. Detailed Salary Structure (A + B)
                          </h3>
                        </div>
                        <span className="text-xs font-bold text-emerald-700 tabular-nums">
                          Gross (A): {formatINR(financials.gross)}/mo · {formatINR(financials.annualGross)}/yr
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                        <CurrencyField
                          id="basic-salary"
                          label="Basic Salary"
                          accent="emerald"
                          value={formData.basicSalary}
                          onChange={(val) => updateField("basicSalary", val)}
                          hint={`Annual: ${formatINR(financials.basic * 12)} · 50% of CTC`}
                          presets={[
                            {
                              label: "50% CTC",
                              onApply: () =>
                                updateField(
                                  "basicSalary",
                                  String(Math.round(financials.monthlyGrossCTC * 0.5))
                                ),
                            },
                          ]}
                        />
                        <CurrencyField
                          id="house-rent-allowance"
                          label="House Rent Allowance (HRA)"
                          accent="emerald"
                          value={formData.houseRentAllowance}
                          onChange={(val) => updateField("houseRentAllowance", val)}
                          hint={`Annual: ${formatINR(financials.hra * 12)} · Hyderabad non-metro`}
                          presets={[
                            {
                              label: "40% Basic",
                              onApply: () =>
                                updateField(
                                  "houseRentAllowance",
                                  String(Math.round(financials.basic * 0.4))
                                ),
                            },
                            {
                              label: "50% Basic",
                              onApply: () =>
                                updateField(
                                  "houseRentAllowance",
                                  String(Math.round(financials.basic * 0.5))
                                ),
                            },
                          ]}
                        />
                        <CurrencyField
                          id="special-allowance"
                          label="Special / Conveyance Allowance"
                          accent="emerald"
                          value={formData.specialAllowance}
                          onChange={(val) => updateField("specialAllowance", val)}
                          hint={`Annual: ${formatINR(financials.special * 12)} · Balancing component`}
                          presets={[
                            {
                              label: "Auto-Balance",
                              onApply: () =>
                                updateField(
                                  "specialAllowance",
                                  String(Math.max(0, financials.balanceRemaining))
                                ),
                            },
                          ]}
                        />
                        <CurrencyField
                          id="employer-pf"
                          label="Employer's Contribution to PF (B)"
                          accent="emerald"
                          value={formData.employerPF}
                          onChange={(val) => updateField("employerPF", val)}
                          hint={`Annual: ${formatINR(financials.employerPF * 12)} · Part of CTC`}
                          presets={[
                            {
                              label: "₹1,800 Cap",
                              onApply: () => updateField("employerPF", "1800"),
                            },
                            {
                              label: "12% Basic",
                              onApply: () =>
                                updateField(
                                  "employerPF",
                                  String(Math.round(financials.basic * 0.12))
                                ),
                            },
                          ]}
                        />
                      </div>

                      {/* Structure Totals Strip */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-emerald-200/60 text-xs tabular-nums">
                        <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-white border border-emerald-200/70">
                          <span className="font-semibold text-slate-700">Gross Monthly Salary (A)</span>
                          <span className="font-extrabold text-emerald-700">
                            {formatINR(financials.gross)} <span className="text-[10px] font-medium text-slate-400">({formatINR(financials.annualGross)}/yr)</span>
                          </span>
                        </div>
                        <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-sky-50 border border-sky-200/80">
                          <span className="font-semibold text-[#004494]">Total CTC (A + B)</span>
                          <span className="font-extrabold text-[#005bb5]">
                            {formatINR(financials.computedMonthlyCTC)} <span className="text-[10px] font-medium text-slate-500">({formatINR(financials.computedMonthlyCTC * 12)}/yr)</span>
                          </span>
                        </div>
                      </div>

                      {financials.balanceRemaining < 0 && (
                        <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-[11px] flex items-center gap-2">
                          <AlertCircle className="w-4 h-4 shrink-0 text-amber-600" />
                          <span>
                            Basic + HRA + Employer PF exceeds Monthly Gross CTC ({formatINR(financials.monthlyGrossCTC)}). Adjust values or Annual CTC.
                          </span>
                        </div>
                      )}
                      {financials.ctcMismatch && financials.balanceRemaining >= 0 && (
                        <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-[11px] flex items-center justify-between gap-2">
                          <span>
                            Current A + B ({formatINR(financials.computedMonthlyCTC)}/mo) differs from entered Monthly CTC ({formatINR(financials.monthlyGrossCTC)}/mo).
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateField(
                                "specialAllowance",
                                String(Math.max(0, financials.balanceRemaining))
                              )
                            }
                            className="px-2 py-1 rounded-md bg-amber-600 text-white font-semibold shrink-0 cursor-pointer hover:bg-amber-700"
                          >
                            Balance
                          </button>
                        </div>
                      )}
                    </div>

                    {/* 3. Monthly Deductions (C) */}
                    <div className="p-4 sm:p-5 rounded-2xl border border-rose-200/70 bg-rose-50/30 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-rose-200/60">
                        <div className="flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-rose-500" />
                          <h3 className="text-xs font-extrabold uppercase tracking-wider text-rose-800">
                            3. Monthly Deductions (C)
                          </h3>
                        </div>
                        <span className="text-xs font-bold text-rose-700 tabular-nums">
                          Total (C): {formatINR(financials.totalDeductions)}/mo · {formatINR(financials.totalDeductions * 12)}/yr
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-start">
                        <CurrencyField
                          id="employee-pf"
                          label="Employee's PF Contribution"
                          accent="rose"
                          value={formData.employeePF}
                          onChange={(val) => updateField("employeePF", val)}
                          hint={`Annual: ${formatINR(financials.pf * 12)}`}
                          presets={[
                            {
                              label: "₹1,800 Cap",
                              onApply: () => updateField("employeePF", "1800"),
                            },
                            {
                              label: "12% Basic",
                              onApply: () =>
                                updateField(
                                  "employeePF",
                                  String(Math.round(financials.basic * 0.12))
                                ),
                            },
                          ]}
                        />
                        <CurrencyField
                          id="professional-tax"
                          label="Professional Tax (PT)"
                          accent="rose"
                          value={formData.professionalTax}
                          onChange={(val) => updateField("professionalTax", val)}
                          hint={`Annual: ${formatINR(financials.pt * 12)} · TG slab > ₹20k`}
                          presets={[
                            {
                              label: "₹200 Std",
                              onApply: () => updateField("professionalTax", "200"),
                            },
                          ]}
                        />
                        <CurrencyField
                          id="income-tax"
                          label="Income Tax (TDS)"
                          accent="rose"
                          value={formData.incomeTax}
                          onChange={(val) => updateField("incomeTax", val)}
                          hint={`Annual: ${formatINR(financials.it * 12)} · New Regime`}
                        />
                      </div>
                    </div>

                    {/* 4. Final Take-Home Summary & Statutory Note */}
                    <div className="p-4 sm:p-5 rounded-2xl border border-slate-200/90 bg-white space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 tabular-nums">
                        <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200/80">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                            Monthly Net In-Hand (A − C)
                          </p>
                          <p className="text-xl font-black text-emerald-900 mt-0.5">
                            {formatINR(financials.net)}
                          </p>
                        </div>
                        <div className="p-3.5 rounded-xl bg-sky-50/70 border border-sky-200/80">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-[#005bb5]">
                            Annual Net In-Hand Salary
                          </p>
                          <p className="text-xl font-black text-[#003d82] mt-0.5">
                            {formatINR(financials.annualNet)}
                          </p>
                        </div>
                      </div>

                      <div className="p-3 rounded-xl bg-slate-50 border-l-4 border-[#018ffc] text-[11px] leading-relaxed text-slate-600">
                        <p>
                          <strong className="text-slate-800">Statutory Note:</strong>{" "}
                          Uses the statutory PF ceiling cap of ₹1,800/month and Telangana Professional Tax of ₹200/month (for Gross &gt; ₹20,000/month). Income Tax (TDS) is ₹0 under the New Tax Regime rebate (up to ₹12 Lakh).
                        </p>
                        <p className="mt-1">
                          <strong className="text-slate-800">Variations:</strong>{" "}
                          Calculating PF at 12% of full Basic instead of capping at ₹1,800 lowers monthly in-hand (e.g., −₹900/mo on a 4.5 LPA package). Gratuity (~4.81% of Basic) or variable pay carved inside CTC further reduces fixed take-home.
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Action Footer */}
              <div className="px-5 sm:px-7 py-4 border-t border-slate-200/80 bg-slate-50/70 flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-2">
                  {activeStep > 0 ? (
                    <button
                      type="button"
                      onClick={() => {
                        setSubmitError("");
                        setActiveStep((prev) => Math.max(0, prev - 1));
                      }}
                      className="px-3.5 py-2 bg-white border border-slate-300 text-slate-700 rounded-xl text-xs sm:text-sm font-semibold hover:bg-slate-100 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" /> Back
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onClose}
                      disabled={submitting}
                      className="px-4 py-2 bg-white border border-slate-300 text-slate-700 rounded-xl text-xs sm:text-sm font-semibold hover:bg-slate-100 transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2.5">
                  {activeStep < STEPS.length - 1 ? (
                    <button
                      type="button"
                      onClick={handleNextStep}
                      className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs sm:text-sm font-semibold transition-colors inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
                    >
                      Continue <ChevronRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleSave}
                      disabled={!selectedAdminData || submitting}
                      className="px-5 py-2.5 bg-gradient-to-r from-[#018ffc] to-[#005bb5] hover:brightness-110 text-white rounded-xl text-xs sm:text-sm font-bold transition-all shadow-md shadow-sky-500/25 disabled:opacity-45 disabled:cursor-not-allowed inline-flex items-center gap-2 cursor-pointer"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" /> Enrolling...
                        </>
                      ) : (
                        <>
                          <Check className="w-4 h-4" /> Enroll Member
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* RIGHT PANE: Dark Obsidian Financial & Profile Summary */}
            <aside className="lg:w-[340px] xl:w-[370px] shrink-0 bg-[#0B1220] text-slate-100 p-5 sm:p-6 flex flex-col justify-between gap-5 border-t lg:border-t-0 lg:border-l border-slate-800 overflow-y-auto relative">
              <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[#018ffc]/15 to-transparent pointer-events-none" />

              <div className="space-y-5 relative z-10">
                {/* Live Employee Preview Card */}
                <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#018ffc] to-[#005bb5] text-white font-bold text-sm flex items-center justify-center shrink-0 shadow-lg shadow-sky-500/20">
                      {selectedAdminData ? getInitials(selectedAdminData.name) : "U"}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-white truncate">
                        {selectedAdminData ? selectedAdminData.name : "Select a Staff Member"}
                      </p>
                      <p className="text-xs text-slate-400 truncate">
                        {selectedAdminData ? selectedAdminData.email : "Awaiting directory link"}
                      </p>
                    </div>
                  </div>

                  {formData.doj && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      <span className="px-2 py-0.5 rounded-md bg-slate-800 border border-slate-700 text-[10px] font-medium text-slate-300">
                        DOJ {formData.doj}
                      </span>
                    </div>
                  )}
                </div>

                {/* Live Take-Home Summary */}
                <div className="p-4 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-900/60 border border-slate-800 space-y-4">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-widest text-sky-400">
                      Estimated Net Monthly Pay
                    </span>
                    <div className="mt-1 flex items-baseline justify-between gap-2">
                      <span className="text-2xl sm:text-3xl font-black text-white tabular-nums tracking-tight">
                        {formatINR(financials.net)}
                      </span>
                      <span className="text-[11px] font-semibold text-emerald-400 tabular-nums">
                        {financials.takeHomeRatio}% take-home
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1 tabular-nums">
                      Annual Net In-Hand: <span className="text-emerald-300 font-semibold">{formatINR(financials.annualNet)}</span>
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
                      Annual CTC: <span className="text-slate-200 font-semibold">{formatINR(financials.annualCTC)}</span>
                    </p>
                  </div>

                  {/* Proportional Distribution Bar */}
                  <div className="space-y-1.5">
                    <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden flex">
                      <div
                        style={{
                          width: `${
                            financials.gross + financials.totalDeductions > 0
                              ? 100 - financials.deductionBarPct
                              : 0
                          }%`,
                        }}
                        className="h-full bg-gradient-to-r from-[#018ffc] to-emerald-400 transition-all duration-300"
                      />
                      <div
                        style={{ width: `${financials.deductionBarPct}%` }}
                        className="h-full bg-rose-500 transition-all duration-300"
                      />
                    </div>
                    <div className="flex justify-between text-[10px] text-slate-400 tabular-nums">
                      <span>Gross (A) {formatINR(financials.gross)}</span>
                      <span>Ded. (C) {formatINR(financials.totalDeductions)}</span>
                    </div>
                  </div>

                  {/* Mini Line-Item Ledger */}
                  <div className="pt-2 border-t border-slate-800/90 space-y-1.5 text-xs tabular-nums">
                    <div className="flex justify-between text-slate-300">
                      <span>Basic + HRA + Special (A)</span>
                      <span className="font-semibold text-emerald-400">
                        +{formatINR(financials.gross)}
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>Employer PF (B)</span>
                      <span className="font-semibold text-sky-400">
                        {formatINR(financials.employerPF)}
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>Total CTC (A + B)</span>
                      <span className="font-semibold text-slate-200">
                        {formatINR(financials.computedMonthlyCTC)}/mo
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>PF / PT / TDS (C)</span>
                      <span className="font-semibold text-rose-400">
                        -{formatINR(financials.totalDeductions)}
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>Payout Bank</span>
                      <span className="font-medium text-slate-200 truncate max-w-[160px]">
                        {formData.bank.trim()
                          ? `${formData.bank} (${maskAccount(formData.accountNumber)})`
                          : "Not set"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Readiness Checklist */}
              <div className="relative z-10 pt-2 border-t border-slate-800/80 space-y-2">
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                  Onboarding Readiness
                </p>
                <div className="space-y-1.5">
                  {readinessChecks.map((item) => (
                    <div key={item.label} className="flex items-center gap-2 text-xs">
                      <span
                        className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${
                          item.done
                            ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40"
                            : "bg-slate-800 text-slate-600 border border-slate-700"
                        }`}
                      >
                        <Check className="w-2.5 h-2.5" />
                      </span>
                      <span className={item.done ? "text-slate-200 font-medium" : "text-slate-500"}>
                        {item.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </aside>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default AddMemberModal;

import React, { useEffect, useMemo, useRef, useState } from "react";
import axios from "../../../axiosConfig";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  User,
  Briefcase,
  Check,
  Phone,
  Mail,
  Calendar,
  UploadCloud,
  FileCheck2,
  AlertCircle,
  ChevronRight,
  ChevronLeft,
  Loader2,
  Clock,
  Sparkles,
  Trash2,
  BadgeCheck,
} from "lucide-react";

const POSITION_OPTIONS = [
  "Full Stack Developer",
  "Data Analyst",
  "AI Developer",
  "Software Developer",
  "Software Engineer",
  "Other",
].map((option) => ({
  label: option === "Other" ? "Other (specify)" : option,
  value: option,
}));

const AVAILABILITY_OPTIONS = [
  "Immediate",
  "Within 15 days",
  "Within 30 days",
];

const EXPERIENCE_OPTIONS = [
  "Fresher",
  "0–1 Year",
  "1–3 Years",
  "3+ Years",
];

const GENDER_OPTIONS = ["Male", "Female", "Other"];

const STEPS = [
  { id: 0, key: "personal", label: "Personal Details", shortLabel: "Personal", icon: User },
  { id: 1, key: "role", label: "Position & Documents", shortLabel: "Role & CV", icon: Briefcase },
];

const INITIAL_FORM = {
  fullName: "",
  gender: "",
  mobile: "",
  email: "",
  position: "",
  positionOther: "",
  availability: "",
  experience: "",
  doj: "",
  employeeId: "",
};

const KNOWN_POSITION_VALUES = new Set(
  POSITION_OPTIONS.map((option) => option.value).filter((value) => value !== "Other")
);

const buildInitialFormState = (applicant) => {
  if (!applicant) return INITIAL_FORM;
  const rawPosition = String(applicant.position || "").trim();
  const isKnownPosition = KNOWN_POSITION_VALUES.has(rawPosition);
  return {
    fullName: applicant.fullName || applicant.title || "",
    gender: applicant.gender || "",
    mobile: applicant.mobile || "",
    email: applicant.email || "",
    position: rawPosition ? (isKnownPosition ? rawPosition : "Other") : "",
    positionOther: rawPosition && !isKnownPosition ? rawPosition : "",
    availability: applicant.availability || "",
    experience: applicant.experience || "",
    doj: applicant.doj || "",
    employeeId: applicant.employeeId || "",
  };
};

const getInitials = (name) => {
  const parts = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "C";
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase();
};

const formatFileSize = (bytes) => {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const RecruitmentAddModal = ({
  isOpen,
  onClose,
  onCreated,
  onUpdated,
  initialApplicant = null,
  token,
}) => {
  const isEditMode = Boolean(initialApplicant);
  const [activeStep, setActiveStep] = useState(0);
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [resumeFile, setResumeFile] = useState(null);
  const [resumeData, setResumeData] = useState("");
  const [resumePreviewUrl, setResumePreviewUrl] = useState("");
  const [hasExistingResume, setHasExistingResume] = useState(false);
  const [existingResumeName, setExistingResumeName] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const fileInputRef = useRef(null);

  const positionValue = useMemo(() => {
    if (formData.position === "Other") {
      return formData.positionOther.trim();
    }
    return formData.position;
  }, [formData.position, formData.positionOther]);

  useEffect(() => {
    if (!isOpen) return;
    setError("");
    setActiveStep(0);
    if (initialApplicant) {
      setFormData(buildInitialFormState(initialApplicant));
      setResumeFile(null);
      setResumeData("");
      setResumePreviewUrl("");
      const hasResume = Boolean(
        initialApplicant.hasResume || initialApplicant.resumeData
      );
      setHasExistingResume(hasResume);
      setExistingResumeName(hasResume ? initialApplicant.resumeName || "resume.pdf" : "");
    } else {
      setFormData(INITIAL_FORM);
      setResumeFile(null);
      setResumeData("");
      setResumePreviewUrl("");
      setHasExistingResume(false);
      setExistingResumeName("");
    }
  }, [isOpen, initialApplicant]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !submitting) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, submitting, onClose]);

  const handleChange = (field) => (e) => {
    setError("");
    setFormData((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const setField = (field, value) => {
    setError("");
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const processResumeFile = (file) => {
    if (!file) return;
    const validExt = /\.(pdf|doc|docx|png|jpe?g|webp)$/i.test(file.name || "");
    if (!validExt) {
      setError(
        "Please upload a PDF, DOC, DOCX, or image (PNG, JPG, JPEG, WEBP) file."
      );
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Resume file size must be 5 MB or less.");
      setResumeFile(null);
      setResumeData("");
      setResumePreviewUrl("");
      return;
    }
    const isImageFile =
      file.type?.startsWith("image/") ||
      /\.(png|jpe?g|webp)$/i.test(file.name || "");
    setError("");
    setResumeFile(file);
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || "");
      const base64 = result.split(",")[1] || "";
      setResumeData(base64);
      setResumePreviewUrl(isImageFile ? result : "");
    };
    reader.onerror = () => {
      setError("Failed to read selected resume file.");
      setResumeFile(null);
      setResumeData("");
      setResumePreviewUrl("");
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    processResumeFile(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer?.files?.[0];
    processResumeFile(file);
  };

  const clearResume = () => {
    setResumeFile(null);
    setResumeData("");
    setResumePreviewUrl("");
    setHasExistingResume(false);
    setExistingResumeName("");
    setError("");
  };

  const validateStepOne = () => {
    if (!formData.fullName.trim()) return "Full Name is required.";
    if (!formData.gender) return "Gender is required.";
    if (!formData.mobile.trim()) return "Mobile Number is required.";
    if (!formData.email.trim()) return "Email ID is required.";
    return "";
  };

  const validateAll = () => {
    const stepOneErr = validateStepOne();
    if (stepOneErr) return { message: stepOneErr, step: 0 };
    if (!positionValue) return { message: "Applying for Position is required.", step: 1 };
    if (!formData.availability) return { message: "Joining Availability is required.", step: 1 };
    if (!formData.experience) return { message: "Total Experience is required.", step: 1 };
    return null;
  };

  const handleContinue = () => {
    const err = validateStepOne();
    if (err) {
      setError(err);
      return;
    }
    setError("");
    setActiveStep(1);
  };

  const handleSubmit = async () => {
    const validation = validateAll();
    if (validation) {
      setError(validation.message);
      setActiveStep(validation.step);
      return;
    }

    setError("");
    setSubmitting(true);
    try {
      const payload = {
        fullName: formData.fullName.trim(),
        gender: formData.gender,
        mobile: formData.mobile.trim(),
        email: formData.email.trim(),
        position: positionValue,
        availability: formData.availability,
        experience: formData.experience,
        doj: formData.doj,
        ...(isEditMode || formData.employeeId.trim()
          ? { employeeId: formData.employeeId.trim() }
          : {}),
      };

      if (resumeFile && resumeData) {
        payload.resumeName = resumeFile.name || "resume.pdf";
        payload.resumeData = resumeData;
      }

      if (isEditMode) {
        const targetId = initialApplicant._id || initialApplicant.id;
        const authConfig = token
          ? { headers: { Authorization: `Bearer ${token}` } }
          : undefined;
        const res = await axios.put(`/recruitments/${targetId}`, payload, authConfig);
        if (onUpdated) onUpdated(res.data?.recruitment);
        onClose();
      } else {
        const res = await axios.post("/recruitments", {
          ...payload,
          resumeName: payload.resumeName || "",
          resumeData: payload.resumeData || "",
        });
        if (onCreated) onCreated(res.data?.recruitment);
        setFormData(INITIAL_FORM);
        setResumeFile(null);
        setResumeData("");
        setResumePreviewUrl("");
        setActiveStep(0);
        onClose();
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          (isEditMode ? "Failed to update recruitment" : "Failed to save recruitment")
      );
    } finally {
      setSubmitting(false);
    }
  };

  const stepOneDone = Boolean(
    formData.fullName.trim() &&
      formData.gender &&
      formData.mobile.trim() &&
      formData.email.trim()
  );
  const roleDetailsDone = Boolean(
    positionValue && formData.availability && formData.experience
  );
  const activeResumeName =
    resumeFile?.name || (isEditMode && hasExistingResume ? existingResumeName : "");
  const resumeDone = Boolean((resumeFile && resumeData) || (isEditMode && hasExistingResume));
  const stepTwoDone = roleDetailsDone;

  const checklist = [
    { label: "Personal contact details", done: stepOneDone },
    { label: "Position, availability & experience", done: roleDetailsDone },
    { label: "Resume attached (PDF/DOC/Image, optional)", done: resumeDone, optional: true },
  ];
  const requiredChecklist = checklist.filter((item) => !item.optional);
  const completedCount = requiredChecklist.filter((item) => item.done).length;
  const readinessPct = Math.round((completedCount / requiredChecklist.length) * 100);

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
            aria-labelledby="add-recruitment-title"
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="relative z-10 w-full max-w-5xl bg-white rounded-3xl shadow-2xl border border-slate-200/80 overflow-hidden flex flex-col lg:flex-row max-h-[92vh] lg:h-[min(88vh,680px)] my-auto"
          >
            {/* LEFT PANE: Interactive Form Studio */}
            <div className="flex-1 flex flex-col min-w-0 bg-white overflow-hidden">
              {/* Studio Header + 2-Step Segmented Stepper */}
              <div className="px-5 sm:px-7 pt-5 pb-4 border-b border-slate-200/80 bg-slate-50/60 shrink-0 space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-sky-50 border border-sky-200/80 text-[10px] font-bold uppercase tracking-wider text-[#018ffc] mb-1.5">
                      <Sparkles className="w-3 h-3" /> Talent Pipeline
                    </div>
                    <h2
                      id="add-recruitment-title"
                      className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight"
                    >
                      {isEditMode ? "Update Candidate Details" : "Add Recruitment Applicant"}
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {isEditMode
                        ? "Modify candidate identity, role fit, joining schedule, or resume"
                        : "Capture candidate identity, role fit, joining schedule, and resume"}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={onClose}
                    disabled={submitting}
                    aria-label="Close modal"
                    className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-xl transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* 2-Step Segmented Navigation */}
                <div className="grid grid-cols-2 gap-2.5">
                  {STEPS.map((step) => {
                    const Icon = step.icon;
                    const isActive = activeStep === step.id;
                    const isCompleted =
                      (step.id === 0 && stepOneDone) ||
                      (step.id === 1 && stepTwoDone);

                    return (
                      <button
                        key={step.key}
                        type="button"
                        onClick={() => {
                          setError("");
                          setActiveStep(step.id);
                        }}
                        className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                          isActive
                            ? "bg-white border-[#018ffc] shadow-sm ring-2 ring-[#018ffc]/15"
                            : "bg-white/60 border-slate-200/80 hover:bg-white hover:border-slate-300"
                        }`}
                      >
                        <div
                          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 text-xs font-bold transition-colors ${
                            isActive
                              ? "bg-[#018ffc] text-white"
                              : isCompleted
                                ? "bg-emerald-50 text-emerald-600 border border-emerald-200"
                                : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          {isCompleted && !isActive ? (
                            <Check className="w-4 h-4" />
                          ) : (
                            <Icon className="w-4 h-4" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                            Step 0{step.id + 1}
                          </span>
                          <span
                            className={`block text-xs sm:text-sm font-bold truncate ${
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
                <AnimatePresence>
                  {error && (
                    <motion.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      className="flex items-start justify-between gap-3 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium"
                    >
                      <div className="flex items-start gap-2.5">
                        <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                        <span>{error}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setError("")}
                        aria-label="Dismiss error"
                        className="text-rose-400 hover:text-rose-700 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* STEP 01: PERSONAL DETAILS */}
                {activeStep === 0 && (
                  <div className="space-y-4">
                    <div>
                      <label
                        htmlFor="recruit-full-name"
                        className="text-xs font-semibold text-slate-700 block mb-1.5"
                      >
                        Full Name <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative">
                        <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="recruit-full-name"
                          type="text"
                          placeholder="e.g. Ananya Sharma"
                          value={formData.fullName}
                          onChange={handleChange("fullName")}
                          className="w-full h-11 pl-10 pr-3.5 text-sm bg-slate-50/70 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-[#018ffc]/20 focus:border-[#018ffc] outline-none transition-all placeholder:text-slate-400"
                        />
                      </div>
                    </div>

                    <div>
                      <span className="text-xs font-semibold text-slate-700 block mb-1.5">
                        Gender <span className="text-rose-500">*</span>
                      </span>
                      <div className="grid grid-cols-3 gap-2.5">
                        {GENDER_OPTIONS.map((option) => {
                          const selected = formData.gender === option;
                          return (
                            <button
                              key={option}
                              type="button"
                              onClick={() => setField("gender", option)}
                              className={`h-10 px-3 rounded-xl text-xs sm:text-sm font-semibold border transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                                selected
                                  ? "bg-sky-50 border-[#018ffc] text-[#005bb5] ring-2 ring-[#018ffc]/15"
                                  : "bg-slate-50/70 border-slate-200 text-slate-600 hover:bg-white hover:border-slate-300"
                              }`}
                            >
                              {selected && <Check className="w-3.5 h-3.5 text-[#018ffc]" />}
                              {option}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="recruit-mobile"
                          className="text-xs font-semibold text-slate-700 block mb-1.5"
                        >
                          Mobile Number <span className="text-rose-500">*</span>
                        </label>
                        <div className="relative">
                          <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            id="recruit-mobile"
                            type="tel"
                            placeholder="e.g. +91 9876543210"
                            value={formData.mobile}
                            onChange={handleChange("mobile")}
                            className="w-full h-11 pl-10 pr-3.5 text-sm bg-slate-50/70 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-[#018ffc]/20 focus:border-[#018ffc] outline-none transition-all placeholder:text-slate-400"
                          />
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="recruit-email"
                          className="text-xs font-semibold text-slate-700 block mb-1.5"
                        >
                          Email ID <span className="text-rose-500">*</span>
                        </label>
                        <div className="relative">
                          <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            id="recruit-email"
                            type="email"
                            placeholder="e.g. ananya@gmail.com"
                            value={formData.email}
                            onChange={handleChange("email")}
                            className="w-full h-11 pl-10 pr-3.5 text-sm bg-slate-50/70 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-[#018ffc]/20 focus:border-[#018ffc] outline-none transition-all placeholder:text-slate-400"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* STEP 02: POSITION & DOCUMENTS */}
                {activeStep === 1 && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="recruit-position"
                          className="text-xs font-semibold text-slate-700 block mb-1.5"
                        >
                          Applying for Position <span className="text-rose-500">*</span>
                        </label>
                        <div className="relative">
                          <Briefcase className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <select
                            id="recruit-position"
                            value={formData.position}
                            onChange={(e) => setField("position", e.target.value)}
                            className="w-full h-11 pl-10 pr-3.5 text-sm bg-slate-50/70 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-[#018ffc]/20 focus:border-[#018ffc] outline-none transition-all"
                          >
                            <option value="">Select position</option>
                            {POSITION_OPTIONS.map((p) => (
                              <option key={p.value} value={p.value}>
                                {p.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="recruit-doj"
                          className="text-xs font-semibold text-slate-700 block mb-1.5"
                        >
                          Date of Joining
                        </label>
                        <div className="relative">
                          <Calendar className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            id="recruit-doj"
                            type="date"
                            value={formData.doj}
                            onChange={handleChange("doj")}
                            className="w-full h-11 pl-10 pr-3.5 text-sm bg-slate-50/70 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-[#018ffc]/20 focus:border-[#018ffc] outline-none transition-all"
                          />
                        </div>
                      </div>
                    </div>

                    {formData.position === "Other" && (
                      <div>
                        <label
                          htmlFor="recruit-position-other"
                          className="text-xs font-semibold text-slate-700 block mb-1.5"
                        >
                          Specify Position <span className="text-rose-500">*</span>
                        </label>
                        <input
                          id="recruit-position-other"
                          type="text"
                          placeholder="e.g. DevOps Engineer"
                          value={formData.positionOther}
                          onChange={handleChange("positionOther")}
                          className="w-full h-11 px-3.5 text-sm bg-slate-50/70 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-[#018ffc]/20 focus:border-[#018ffc] outline-none transition-all"
                        />
                      </div>
                    )}

                    <div>
                      <span className="text-xs font-semibold text-slate-700 block mb-1.5">
                        Joining Availability <span className="text-rose-500">*</span>
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        {AVAILABILITY_OPTIONS.map((option) => {
                          const selected = formData.availability === option;
                          return (
                            <button
                              key={option}
                              type="button"
                              onClick={() => setField("availability", option)}
                              className={`h-10 px-3 rounded-xl text-xs font-semibold border transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                                selected
                                  ? "bg-sky-50 border-[#018ffc] text-[#005bb5] ring-2 ring-[#018ffc]/15"
                                  : "bg-slate-50/70 border-slate-200 text-slate-600 hover:bg-white hover:border-slate-300"
                              }`}
                            >
                              <Clock className="w-3.5 h-3.5 shrink-0" />
                              <span>{option}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <span className="text-xs font-semibold text-slate-700 block mb-1.5">
                        Total Experience <span className="text-rose-500">*</span>
                      </span>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {EXPERIENCE_OPTIONS.map((option) => {
                          const selected = formData.experience === option;
                          return (
                            <button
                              key={option}
                              type="button"
                              onClick={() => setField("experience", option)}
                              className={`h-10 px-3 rounded-xl text-xs font-semibold border transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                                selected
                                  ? "bg-sky-50 border-[#018ffc] text-[#005bb5] ring-2 ring-[#018ffc]/15"
                                  : "bg-slate-50/70 border-slate-200 text-slate-600 hover:bg-white hover:border-slate-300"
                              }`}
                            >
                              {selected && <Check className="w-3.5 h-3.5 text-[#018ffc]" />}
                              <span>{option}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {isEditMode && (
                      <div>
                        <label
                          htmlFor="recruit-employee-id"
                          className="text-xs font-semibold text-slate-700 block mb-1.5"
                        >
                          Employee ID{" "}
                          <span className="text-[11px] font-normal text-slate-400">
                            (auto-synced from employee account if onboarded)
                          </span>
                        </label>
                        <div className="relative">
                          <BadgeCheck className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            id="recruit-employee-id"
                            type="text"
                            placeholder="e.g. UDY-042"
                            value={formData.employeeId}
                            onChange={handleChange("employeeId")}
                            className="w-full h-11 pl-10 pr-3.5 text-sm uppercase bg-slate-50/70 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-[#018ffc]/20 focus:border-[#018ffc] outline-none transition-all"
                          />
                        </div>
                      </div>
                    )}

                    <div>
                      <span className="text-xs font-semibold text-slate-700 block mb-1.5">
                        Upload Resume (PDF/DOC/Image){" "}
                        <span className="text-slate-400 font-normal">(Optional)</span>
                      </span>

                      <input
                        ref={fileInputRef}
                        type="file"
                        accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
                        onChange={handleFileChange}
                        className="hidden"
                      />

                      {!resumeFile && !(isEditMode && hasExistingResume) ? (
                        <div
                          role="button"
                          tabIndex={0}
                          onClick={() => fileInputRef.current?.click()}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              fileInputRef.current?.click();
                            }
                          }}
                          onDragOver={(e) => {
                            e.preventDefault();
                            setIsDragging(true);
                          }}
                          onDragLeave={(e) => {
                            e.preventDefault();
                            setIsDragging(false);
                          }}
                          onDrop={handleDrop}
                          className={`rounded-2xl border-2 border-dashed p-5 text-center transition-all cursor-pointer ${
                            isDragging
                              ? "border-[#018ffc] bg-sky-50/70"
                              : "border-slate-200 bg-slate-50/60 hover:border-[#018ffc]/60 hover:bg-sky-50/30"
                          }`}
                        >
                          <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#018ffc] flex items-center justify-center mx-auto mb-2">
                            <UploadCloud className="w-5 h-5" />
                          </div>
                          <p className="text-xs sm:text-sm font-semibold text-slate-700">
                            Drop resume here or{" "}
                            <span className="text-[#018ffc] underline underline-offset-2">
                              browse file
                            </span>
                          </p>
                          <p className="text-[11px] text-slate-400 mt-1">
                            Supports PDF, DOC, DOCX, PNG, JPG, JPEG, WEBP up to 5 MB
                          </p>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between gap-3 p-3.5 rounded-2xl border border-emerald-200 bg-emerald-50/60">
                          <div className="flex items-center gap-3 min-w-0">
                            {resumePreviewUrl ? (
                              <img
                                src={resumePreviewUrl}
                                alt={activeResumeName || "Resume preview"}
                                className="w-10 h-10 rounded-xl object-cover border border-emerald-200 shrink-0 bg-white"
                              />
                            ) : (
                              <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                                <FileCheck2 className="w-5 h-5" />
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="text-xs sm:text-sm font-bold text-slate-800 truncate">
                                {activeResumeName}
                              </p>
                              <p className="text-[11px] text-emerald-700 font-medium">
                                {resumeFile
                                  ? `${formatFileSize(resumeFile.size)} · Ready to upload`
                                  : "Existing resume attached · Keep or replace"}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => fileInputRef.current?.click()}
                              className="px-2.5 py-1.5 text-xs font-semibold text-[#005bb5] bg-white border border-sky-200 rounded-lg hover:bg-sky-50 transition-colors cursor-pointer"
                            >
                              Replace
                            </button>
                            {!isEditMode && (
                              <button
                                type="button"
                                onClick={clearResume}
                                aria-label="Remove resume"
                                className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Action Footer */}
              <div className="px-5 sm:px-7 py-4 border-t border-slate-200/80 bg-slate-50/70 flex items-center justify-between gap-3 shrink-0">
                <div>
                  {activeStep > 0 ? (
                    <button
                      type="button"
                      onClick={() => {
                        setError("");
                        setActiveStep(0);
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
                  {activeStep === 0 ? (
                    <button
                      type="button"
                      onClick={handleContinue}
                      className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs sm:text-sm font-semibold transition-colors inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
                    >
                      Continue <ChevronRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleSubmit}
                      disabled={submitting}
                      className="px-5 py-2.5 bg-gradient-to-r from-[#018ffc] to-[#005bb5] hover:brightness-110 text-white rounded-xl text-xs sm:text-sm font-bold transition-all shadow-md shadow-sky-500/25 disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center gap-2 cursor-pointer"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />{" "}
                          {isEditMode ? "Updating..." : "Saving..."}
                        </>
                      ) : (
                        <>
                          <Check className="w-4 h-4" />{" "}
                          {isEditMode ? "Update Details" : "Save Recruitment"}
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* RIGHT PANE: Dark Obsidian Candidate Preview & Readiness Panel */}
            <aside className="lg:w-[340px] xl:w-[360px] shrink-0 bg-[#0B1220] text-slate-100 p-5 sm:p-6 flex flex-col justify-between gap-5 border-t lg:border-t-0 lg:border-l border-slate-800 overflow-y-auto relative">
              <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[#018ffc]/15 to-transparent pointer-events-none" />

              <div className="space-y-4 relative z-10">
                {/* Live Candidate Preview Card */}
                <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#018ffc] to-[#005bb5] text-white font-bold text-sm flex items-center justify-center shrink-0 shadow-lg shadow-sky-500/20">
                      {getInitials(formData.fullName)}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-white truncate">
                        {formData.fullName.trim() || "New Candidate"}
                      </p>
                      <p className="text-xs text-sky-400 font-semibold truncate">
                        {positionValue || "Position not selected"}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-1.5 text-[11px] text-slate-400 pt-1 border-t border-slate-800/80">
                    <div className="flex items-center gap-2 truncate">
                      <Mail className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      <span className="truncate">{formData.email.trim() || "Email pending"}</span>
                    </div>
                    <div className="flex items-center gap-2 truncate">
                      <Phone className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      <span className="truncate">{formData.mobile.trim() || "Mobile pending"}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {formData.gender && (
                      <span className="px-2 py-0.5 rounded-md bg-slate-800 border border-slate-700 text-[10px] font-medium text-slate-300">
                        {formData.gender}
                      </span>
                    )}
                    {formData.experience && (
                      <span className="px-2 py-0.5 rounded-md bg-slate-800 border border-slate-700 text-[10px] font-medium text-slate-300">
                        {formData.experience}
                      </span>
                    )}
                    {formData.availability && (
                      <span className="px-2 py-0.5 rounded-md bg-slate-800 border border-slate-700 text-[10px] font-medium text-emerald-300">
                        {formData.availability}
                      </span>
                    )}
                    {formData.doj && (
                      <span className="px-2 py-0.5 rounded-md bg-slate-800 border border-slate-700 text-[10px] font-medium text-sky-300">
                        DOJ {formData.doj}
                      </span>
                    )}
                  </div>
                </div>

                {/* Application Readiness Checklist */}
                <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                      Application Readiness
                    </span>
                    <span className="text-xs font-bold text-sky-400 tabular-nums">
                      {readinessPct}%
                    </span>
                  </div>

                  <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#018ffc] to-emerald-400 transition-all duration-300"
                      style={{ width: `${readinessPct}%` }}
                    />
                  </div>

                  <ul className="space-y-2 pt-1">
                    {checklist.map((item) => (
                      <li key={item.label} className="flex items-center gap-2.5 text-xs">
                        <span
                          className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 border ${
                            item.done
                              ? "bg-emerald-500/20 border-emerald-400 text-emerald-300"
                              : "bg-slate-800 border-slate-700 text-slate-500"
                          }`}
                        >
                          {item.done && <Check className="w-2.5 h-2.5" />}
                        </span>
                        <span className={item.done ? "text-slate-200 font-medium" : "text-slate-500"}>
                          {item.label}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Resume Status Footer Card */}
              <div className="relative z-10 p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 flex items-center gap-3">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    resumeDone
                      ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                      : "bg-slate-800 text-slate-500"
                  }`}
                >
                  <FileCheck2 className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-200 truncate">
                    {activeResumeName || "No resume attached"}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {resumeFile
                      ? `${formatFileSize(resumeFile.size)} · Verified`
                      : hasExistingResume
                        ? "Existing resume kept"
                        : "Optional: PDF, DOC, or image in Step 02"}
                  </p>
                </div>
              </div>
            </aside>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default RecruitmentAddModal;

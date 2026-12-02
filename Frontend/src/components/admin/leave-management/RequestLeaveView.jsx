import React, { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import {
  Calendar,
  CalendarCheck,
  CalendarClock,
  CheckCircle2,
  FileText,
  Info,
  Send,
  ShieldAlert,
  Sparkles,
  Upload,
  X,
  AlertTriangle,
  Loader2,
} from "lucide-react";
import axios from "../../../axiosConfig";
import { useToast } from "../attendance/Toast";
import { toDateKeyIST } from "../attendance/AttendanceCalendar";

const getLocalDateOnly = (d = new Date()) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate());

const calculateDaysDifferenceInclusive = (start, end) => {
  if (!start || !end) return 0;
  const s = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  const e = new Date(end.getFullYear(), end.getMonth(), end.getDate());
  return Math.round((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24)) + 1;
};

const formatYMD = (date) => {
  if (!date) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

const formatReadableDate = (date) => {
  if (!date) return "—";
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const QUICK_REASONS = [
  "Family commitment",
  "Medical appointment",
  "Personal errands",
  "Out-of-station travel",
];

export default function RequestLeaveView({
  leaves = [],
  holidays = [],
  quota = { totalRemaining: 24, scheduledRemaining: 12, emergencyRemaining: 12 },
  onLeaveSubmitted,
  onNavigateTab,
}) {
  const { pushToast } = useToast();
  const [leaveType, setLeaveType] = useState("scheduled");
  const [startDate, setStartDate] = useState(null);
  const [endDate, setEndDate] = useState(null);
  const [numberOfDays, setNumberOfDays] = useState(1);
  const [reason, setReason] = useState("");
  const [comment, setComment] = useState("");
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [loading, setLoading] = useState(false);

  const todayLocal = useMemo(() => getLocalDateOnly(), []);
  const scheduledMinDate = useMemo(() => {
    const d = getLocalDateOnly();
    d.setDate(d.getDate() + 7);
    return d;
  }, []);
  const dayAfterTomorrowLocal = useMemo(() => {
    const d = getLocalDateOnly();
    d.setDate(d.getDate() + 2);
    return d;
  }, []);

  const getEmergencyMaxEndDate = (start) => {
    if (!start) return dayAfterTomorrowLocal;
    const maxDurationEnd = new Date(start);
    maxDurationEnd.setDate(start.getDate() + 1);
    return maxDurationEnd > dayAfterTomorrowLocal
      ? dayAfterTomorrowLocal
      : maxDurationEnd;
  };

  const handleScheduledStartChange = (date) => {
    setStartDate(date);
    if (!date) {
      setEndDate(null);
      return;
    }
    const nextEnd = new Date(date);
    nextEnd.setDate(nextEnd.getDate() + (numberOfDays - 1));
    setEndDate(nextEnd);
  };

  const handleScheduledEndChange = (date) => {
    if (!date) {
      setEndDate(null);
      return;
    }
    if (!startDate) {
      setStartDate(date);
      setEndDate(date);
      setNumberOfDays(1);
      return;
    }
    if (date < startDate) {
      setEndDate(startDate);
      setNumberOfDays(1);
      return;
    }
    setEndDate(date);
    setNumberOfDays(calculateDaysDifferenceInclusive(startDate, date));
  };

  const handleScheduledDaysChange = (days) => {
    const safeDays = Math.max(1, days);
    setNumberOfDays(safeDays);
    if (startDate) {
      const nextEnd = new Date(startDate);
      nextEnd.setDate(nextEnd.getDate() + (safeDays - 1));
      setEndDate(nextEnd);
    }
  };

  useEffect(() => {
    if (startDate && leaveType === "emergency") {
      if (!endDate || endDate < startDate) {
        setEndDate(startDate);
      } else {
        const duration = calculateDaysDifferenceInclusive(startDate, endDate);
        if (duration > 2) setEndDate(startDate);
      }
    }
  }, [startDate, leaveType, endDate]);

  const effectiveEndDate = endDate || startDate;
  const calculatedDays = useMemo(() => {
    if (!startDate) return leaveType === "scheduled" ? numberOfDays : 0;
    return calculateDaysDifferenceInclusive(startDate, effectiveEndDate);
  }, [startDate, effectiveEndDate, leaveType, numberOfDays]);

  const conflictingLeave = useMemo(() => {
    if (!startDate) return null;
    const formattedStart = formatYMD(startDate);
    const formattedEnd = formatYMD(effectiveEndDate);
    return leaves
      .filter((l) => l.status === "pending" || l.status === "approved")
      .find((l) => {
        const lStart = String(l.startDate || "").slice(0, 10);
        const lEnd = String(l.endDate || l.startDate || "").slice(0, 10);
        if (!lStart) return false;
        return formattedStart <= lEnd && formattedEnd >= lStart;
      });
  }, [leaves, startDate, effectiveEndDate]);

  const overlappingHolidays = useMemo(() => {
    if (!startDate) return [];
    const formattedStart = formatYMD(startDate);
    const formattedEnd = formatYMD(effectiveEndDate);
    return holidays.filter((h) => {
      const hDate = toDateKeyIST(h.date);
      return hDate && hDate >= formattedStart && hDate <= formattedEnd;
    });
  }, [holidays, startDate, effectiveEndDate]);

  const handleLeaveTypeSwitch = (nextType) => {
    setLeaveType(nextType);
    if (nextType === "scheduled") {
      setStartDate(null);
      setEndDate(null);
      setNumberOfDays(1);
    } else {
      setStartDate(todayLocal);
      setEndDate(todayLocal);
    }
  };

  const resetForm = () => {
    setLeaveType("scheduled");
    setStartDate(null);
    setEndDate(null);
    setNumberOfDays(1);
    setReason("");
    setComment("");
    setSelectedDoc(null);
  };

  const handleFileSelect = (file) => {
    if (!file) return;
    const allowedTypes = [
      "application/pdf",
      "image/jpeg",
      "image/png",
      "image/webp",
    ];
    const isAllowed =
      allowedTypes.includes(file.type) ||
      /\.(pdf|jpg|jpeg|png|webp)$/i.test(file.name);
    if (!isAllowed) {
      pushToast({
        title: "Invalid File Type",
        message: "Only PDF, JPEG, PNG, and WebP files are allowed.",
        intent: "error",
      });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      pushToast({
        title: "File Too Large",
        message: "Document must be under 5MB.",
        intent: "error",
      });
      return;
    }
    setSelectedDoc(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!startDate) {
      pushToast({
        title: "Validation Error",
        message: "Please select a start date for your leave.",
        intent: "error",
      });
      return;
    }
    if (!reason.trim()) {
      pushToast({
        title: "Validation Error",
        message: "Please provide a reason for your leave request.",
        intent: "error",
      });
      return;
    }

    const formattedStartDate = formatYMD(startDate);
    const targetEnd = effectiveEndDate || startDate;
    const formattedEndDate = formatYMD(targetEnd);

    if (conflictingLeave) {
      const cStart = String(conflictingLeave.startDate || "").slice(0, 10);
      const cEnd = String(conflictingLeave.endDate || conflictingLeave.startDate || "").slice(0, 10);
      const isIdentical = formattedStartDate === cStart && formattedEndDate === cEnd;
      const conflictRange = cStart === cEnd ? cStart : `${cStart} to ${cEnd}`;
      const selectedRange =
        formattedStartDate === formattedEndDate
          ? formattedStartDate
          : `${formattedStartDate} to ${formattedEndDate}`;

      pushToast({
        title: isIdentical ? "Duplicate Leave Request" : "Overlapping Leave Request",
        message: isIdentical
          ? `You already have an active (${conflictingLeave.status}) leave request for ${conflictRange}.`
          : `Active (${conflictingLeave.status}) leave for ${conflictRange} overlaps with ${selectedRange}.`,
        intent: "error",
      });
      return;
    }

    if (leaveType === "emergency") {
      if (targetEnd < startDate) {
        pushToast({
          title: "Validation Error",
          message: "End Date cannot be earlier than Start Date.",
          intent: "error",
        });
        return;
      }
      const duration = calculateDaysDifferenceInclusive(startDate, targetEnd);
      if (duration < 1 || duration > 2) {
        pushToast({
          title: "Validation Error",
          message: "Emergency leave duration must be 1 or 2 days only.",
          intent: "error",
        });
        return;
      }
      const sLocal = getLocalDateOnly(startDate);
      const eLocal = getLocalDateOnly(targetEnd);
      if (sLocal < todayLocal || sLocal > dayAfterTomorrowLocal) {
        pushToast({
          title: "Validation Error",
          message: "Emergency leave can be requested for today or the next 2 days only.",
          intent: "error",
        });
        return;
      }
      if (eLocal < todayLocal || eLocal > dayAfterTomorrowLocal) {
        pushToast({
          title: "Validation Error",
          message: "Emergency leave End Date must be within the next 2 days.",
          intent: "error",
        });
        return;
      }
    }

    setLoading(true);
    const formData = new FormData();
    formData.append("leaveType", leaveType);
    formData.append("startDate", formattedStartDate);
    formData.append("endDate", formattedEndDate);
    formData.append("reason", reason.trim());
    if (comment.trim()) formData.append("comment", comment.trim());
    formData.append("numberOfDays", calculatedDays);
    if (selectedDoc) formData.append("document", selectedDoc);

    try {
      await axios.post("/leaves", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      pushToast({
        title: "Leave Request Submitted",
        message: "Your application has been sent for review.",
        intent: "success",
      });
      resetForm();
      window.dispatchEvent(new CustomEvent("leaveStatusUpdated"));
      onLeaveSubmitted?.();
    } catch (error) {
      const errorMessage =
        error.response?.data?.detailedError ||
        error.response?.data?.message ||
        error.message ||
        "Failed to submit leave request.";
      pushToast({
        title: "Submission Failed",
        message: errorMessage,
        intent: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* LEFT COLUMN: Leave Application Studio */}
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-7 bg-white rounded-3xl border border-slate-200/80 shadow-xs p-5 sm:p-6 space-y-5"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-sky-50 border border-sky-100 text-[#018ffc] flex items-center justify-center">
              <Send className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-[#102B50]">
                New Leave Application
              </h3>
              <p className="text-xs text-slate-500">
                Choose leave category, dates, and supporting details
              </p>
            </div>
          </div>
          <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-semibold px-3 py-1 rounded-full bg-slate-100 text-slate-600">
            <Sparkles className="w-3.5 h-3.5 text-[#018ffc]" />
            Instant Validation
          </span>
        </div>

        {/* Leave Category Selector Cards */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
            Leave Category
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => handleLeaveTypeSwitch("scheduled")}
              className={`text-left p-4 rounded-2xl border-2 transition-all cursor-pointer ${
                leaveType === "scheduled"
                  ? "border-[#018ffc] bg-sky-50/70 shadow-xs"
                  : "border-slate-200/80 bg-white hover:border-slate-300"
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span
                  className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                    leaveType === "scheduled"
                      ? "bg-[#018ffc] text-white"
                      : "bg-slate-100 text-slate-500"
                  }`}
                >
                  <CalendarClock className="w-4 h-4" />
                </span>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-purple-100 text-purple-700">
                  {quota.scheduledRemaining} left
                </span>
              </div>
              <p className="text-sm font-bold text-slate-900">Scheduled Leave</p>
              <p className="text-xs text-slate-500 mt-0.5">
                Planned time off • Apply 7+ days in advance
              </p>
            </button>

            <button
              type="button"
              onClick={() => handleLeaveTypeSwitch("emergency")}
              className={`text-left p-4 rounded-2xl border-2 transition-all cursor-pointer ${
                leaveType === "emergency"
                  ? "border-amber-500 bg-amber-50/60 shadow-xs"
                  : "border-slate-200/80 bg-white hover:border-slate-300"
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span
                  className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                    leaveType === "emergency"
                      ? "bg-amber-500 text-white"
                      : "bg-slate-100 text-slate-500"
                  }`}
                >
                  <ShieldAlert className="w-4 h-4" />
                </span>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                  {quota.emergencyRemaining} left
                </span>
              </div>
              <p className="text-sm font-bold text-slate-900">Emergency Leave</p>
              <p className="text-xs text-slate-500 mt-0.5">
                Urgent leave • Today to +2 days (max 2 days)
              </p>
            </button>
          </div>
        </div>

        {/* Date Controls */}
        <AnimatePresence mode="wait">
          {leaveType === "scheduled" ? (
            <motion.div
              key="scheduled-fields"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              className="space-y-4 bg-slate-50/80 p-4 rounded-2xl border border-slate-200/70"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Start Date (7+ days ahead)
                  </label>
                  <DatePicker
                    selected={startDate}
                    onChange={handleScheduledStartChange}
                    dateFormat="yyyy-MM-dd"
                    minDate={scheduledMinDate}
                    placeholderText="Choose start date"
                    className="w-full h-10 px-3.5 text-sm bg-white border border-slate-300 rounded-xl focus:border-[#018ffc] focus:ring-2 focus:ring-[#018ffc]/15 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    End Date
                  </label>
                  <DatePicker
                    selected={endDate}
                    onChange={handleScheduledEndChange}
                    dateFormat="yyyy-MM-dd"
                    minDate={startDate || scheduledMinDate}
                    placeholderText="Choose end date"
                    className="w-full h-10 px-3.5 text-sm bg-white border border-slate-300 rounded-xl focus:border-[#018ffc] focus:ring-2 focus:ring-[#018ffc]/15 outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="lm-days"
                  className="block text-xs font-bold text-slate-700 mb-1.5"
                >
                  Number of Days
                </label>
                <div className="flex items-center gap-2">
                  <div className="flex gap-1">
                    {[1, 2, 3, 5].map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => handleScheduledDaysChange(d)}
                        className={`w-8 h-10 rounded-xl text-xs font-bold transition cursor-pointer ${
                          numberOfDays === d
                            ? "bg-[#018ffc] text-white shadow-xs"
                            : "bg-white border border-slate-300 text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                  <select
                    id="lm-days"
                    value={numberOfDays}
                    onChange={(e) =>
                      handleScheduledDaysChange(parseInt(e.target.value, 10))
                    }
                    className="flex-1 h-10 px-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:border-[#018ffc] outline-none font-medium text-slate-700"
                  >
                    {[...Array(Math.max(10, numberOfDays))].map((_, i) => (
                      <option key={i + 1} value={i + 1}>
                        {i + 1} {i === 0 ? "Day" : "Days"}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="emergency-fields"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-amber-50/60 p-4 rounded-2xl border border-amber-200/70"
            >
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Start Date
                </label>
                <DatePicker
                  selected={startDate}
                  onChange={(date) => {
                    setStartDate(date);
                    if (date) {
                      if (!endDate || endDate < date) {
                        setEndDate(date);
                      } else if (calculateDaysDifferenceInclusive(date, endDate) > 2) {
                        setEndDate(date);
                      }
                    }
                  }}
                  dateFormat="yyyy-MM-dd"
                  minDate={todayLocal}
                  maxDate={dayAfterTomorrowLocal}
                  placeholderText="Select start date"
                  className="w-full h-10 px-3.5 text-sm bg-white border border-amber-300 rounded-xl focus:border-amber-500 focus:ring-2 focus:ring-amber-500/15 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  End Date (Max 2 days)
                </label>
                <DatePicker
                  selected={endDate}
                  onChange={(date) => setEndDate(date)}
                  dateFormat="yyyy-MM-dd"
                  minDate={startDate || todayLocal}
                  maxDate={getEmergencyMaxEndDate(startDate)}
                  placeholderText="Select end date"
                  className="w-full h-10 px-3.5 text-sm bg-white border border-amber-300 rounded-xl focus:border-amber-500 focus:ring-2 focus:ring-amber-500/15 outline-none"
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Reason & Quick Chips */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label
              htmlFor="lm-reason"
              className="text-xs font-bold text-slate-700"
            >
              Reason <span className="text-rose-500">*</span>
            </label>
            <span className="text-[11px] text-slate-400">Required for review</span>
          </div>
          <input
            id="lm-reason"
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Briefly state the reason for your leave..."
            required
            className="w-full h-11 px-3.5 text-sm bg-white border border-slate-300 rounded-xl focus:border-[#018ffc] focus:ring-2 focus:ring-[#018ffc]/15 outline-none transition"
          />
          <div className="flex flex-wrap gap-1.5 mt-2">
            {QUICK_REASONS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => setReason(chip)}
                className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-slate-100 hover:bg-sky-50 text-slate-600 hover:text-[#018ffc] border border-slate-200/70 transition cursor-pointer"
              >
                + {chip}
              </button>
            ))}
          </div>
        </div>

        {/* Optional Notes */}
        <div>
          <label
            htmlFor="lm-comment"
            className="block text-xs font-bold text-slate-700 mb-1.5"
          >
            Handover / Additional Notes{" "}
            <span className="text-slate-400 font-normal">(Optional)</span>
          </label>
          <textarea
            id="lm-comment"
            rows={2}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Mention task handover contact or extra context..."
            className="w-full p-3 text-sm bg-white border border-slate-300 rounded-xl focus:border-[#018ffc] focus:ring-2 focus:ring-[#018ffc]/15 outline-none transition resize-none"
          />
        </div>

        {/* Supporting Document */}
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5">
            Supporting Document{" "}
            <span className="text-slate-400 font-normal">
              (Optional • PDF/Image, Max 5MB)
            </span>
          </label>
          <div className="flex flex-wrap items-center gap-3 p-3 rounded-2xl border border-dashed border-slate-300 bg-slate-50/60">
            <label
              htmlFor="lm-leave-doc"
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:border-[#018ffc] hover:text-[#018ffc] shadow-2xs cursor-pointer transition"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{selectedDoc ? "Replace File" : "Attach Document"}</span>
            </label>
            <input
              id="lm-leave-doc"
              type="file"
              className="sr-only"
              accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
              onChange={(e) => {
                handleFileSelect(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            {selectedDoc ? (
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium max-w-full">
                <FileText className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate max-w-[200px]">{selectedDoc.name}</span>
                <button
                  type="button"
                  onClick={() => setSelectedDoc(null)}
                  className="text-emerald-600 hover:text-rose-600 cursor-pointer"
                  aria-label="Remove attached file"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <span className="text-xs text-slate-400">
                No document attached yet
              </span>
            )}
          </div>
        </div>

        {/* Conflict Warning */}
        {conflictingLeave && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Overlapping Leave Detected</p>
              <p className="mt-0.5">
                You already have a <strong>{conflictingLeave.status}</strong> leave covering{" "}
                {String(conflictingLeave.startDate || "").slice(0, 10)} to{" "}
                {String(conflictingLeave.endDate || conflictingLeave.startDate || "").slice(0, 10)}.
              </p>
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={loading || !startDate || !reason.trim() || Boolean(conflictingLeave)}
          className="w-full h-11 rounded-xl bg-gradient-to-r from-[#018ffc] to-[#005bb5] hover:from-[#007fe0] hover:to-[#004ca3] text-white font-bold text-sm shadow-md shadow-blue-500/25 flex items-center justify-center gap-2 transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Submitting Request...</span>
            </>
          ) : (
            <>
              <Send className="w-4 h-4" />
              <span>Submit Leave Request</span>
            </>
          )}
        </button>
      </form>

      {/* RIGHT COLUMN: Live Summary, Quota & Policy Guidance */}
      <div className="lg:col-span-5 space-y-4">
        {/* Live Request Summary */}
        <div className="rounded-3xl bg-gradient-to-br from-[#092344] via-[#102B50] to-[#153969] text-white p-5 sm:p-6 shadow-sm border border-[#102B50] space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CalendarCheck className="w-4 h-4 text-sky-300" />
              <h4 className="text-sm font-bold tracking-wide">
                Live Request Summary
              </h4>
            </div>
            <span
              className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full capitalize ${
                leaveType === "emergency"
                  ? "bg-amber-400/20 text-amber-200 border border-amber-300/30"
                  : "bg-sky-400/20 text-sky-200 border border-sky-300/30"
              }`}
            >
              {leaveType}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 bg-white/10 rounded-2xl p-3.5 border border-white/10">
            <div>
              <p className="text-[11px] text-sky-200/80 uppercase font-semibold">
                From
              </p>
              <p className="text-sm font-bold mt-0.5">
                {formatReadableDate(startDate)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-sky-200/80 uppercase font-semibold">
                To
              </p>
              <p className="text-sm font-bold mt-0.5">
                {formatReadableDate(effectiveEndDate)}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs border-t border-white/10 pt-3">
            <span className="text-sky-100/80">Requested Duration</span>
            <span className="text-base font-extrabold tabular-nums text-white">
              {startDate ? `${calculatedDays} ${calculatedDays === 1 ? "day" : "days"}` : "Select dates"}
            </span>
          </div>

          {overlappingHolidays.length > 0 && (
            <div className="p-3 rounded-xl bg-sky-400/15 border border-sky-300/30 text-xs text-sky-100 flex items-start gap-2">
              <Calendar className="w-4 h-4 text-sky-300 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Company Holiday Included</p>
                <p className="text-sky-200/90 mt-0.5">
                  {overlappingHolidays.map((h) => h.title).join(", ")} falls within your selected dates.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Quota Progress Card */}
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold text-[#102B50]">
              Annual Quota Balance
            </h4>
            <button
              type="button"
              onClick={() => onNavigateTab?.("report")}
              className="text-xs font-semibold text-[#018ffc] hover:underline cursor-pointer"
            >
              View full report →
            </button>
          </div>

          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-semibold text-slate-600">Scheduled Quota</span>
                <span className="font-bold text-slate-900 tabular-nums">
                  {quota.scheduledRemaining} / 12 left
                </span>
              </div>
              <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#018ffc] transition-all"
                  style={{ width: `${Math.max(0, Math.min(100, (quota.scheduledRemaining / 12) * 100))}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-semibold text-slate-600">Emergency Quota</span>
                <span className="font-bold text-slate-900 tabular-nums">
                  {quota.emergencyRemaining} / 12 left
                </span>
              </div>
              <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-amber-500 transition-all"
                  style={{ width: `${Math.max(0, Math.min(100, (quota.emergencyRemaining / 12) * 100))}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Policy Highlights */}
        <div className="bg-sky-50/70 rounded-3xl border border-sky-200/70 p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-[#102B50]">
            <Info className="w-4 h-4 text-[#018ffc]" />
            <h4 className="text-xs font-bold uppercase tracking-wider">
              Leave Policy Guidelines
            </h4>
          </div>
          <ul className="space-y-1.5 text-xs text-slate-600">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#018ffc] shrink-0 mt-0.5" />
              <span>Scheduled leaves must be submitted at least 7 days in advance.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
              <span>Emergency leaves cover today through the next 2 days (max 2 days).</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
              <span>Supporting documents can be attached now or uploaded later in Leave Report.</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}

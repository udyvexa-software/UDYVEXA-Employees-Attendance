import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Calendar as CalendarIcon, Clock, Info, Upload, FileText } from "lucide-react";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import axios from "../../../axiosConfig";
import { useToast } from "./Toast";

// Local calendar date helper (prevents UTC timezone shift issues)
const getLocalDateOnly = (d = new Date()) => {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
};

const calculateDaysDifferenceInclusive = (start, end) => {
  if (!start || !end) return 0;
  const s = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  const e = new Date(end.getFullYear(), end.getMonth(), end.getDate());
  const diffTime = e.getTime() - s.getTime();
  return Math.round(diffTime / (1000 * 60 * 60 * 24)) + 1;
};

const LeaveRequestModal = ({ isOpen, onClose, onLeaveApplied }) => {
  const { pushToast } = useToast();
  const [leaveType, setLeaveType] = useState("scheduled");
  const [startDate, setStartDate] = useState(null);
  const [numberOfDays, setNumberOfDays] = useState(1);
  const [reason, setReason] = useState("");
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(false);
  const [endDate, setEndDate] = useState(null);
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [existingLeaves, setExistingLeaves] = useState([]);

  // Fetch current user's leaves to validate against duplicate or overlapping requests
  useEffect(() => {
    if (isOpen) {
      axios
        .get("/leaves")
        .then((res) => {
          if (Array.isArray(res.data)) {
            setExistingLeaves(res.data);
          }
        })
        .catch((err) => {
          console.error("Error fetching existing leaves in modal:", err);
        });
    }
  }, [isOpen]);

  // Dynamic Emergency Leave date bounds (Today, Tomorrow, Day after tomorrow)
  const todayLocal = getLocalDateOnly();
  const dayAfterTomorrowLocal = new Date(todayLocal);
  dayAfterTomorrowLocal.setDate(todayLocal.getDate() + 2);

  // Maximum allowed end date for Emergency Leave based on selected startDate (1 or 2 days duration)
  const getEmergencyMaxEndDate = (start) => {
    if (!start) return dayAfterTomorrowLocal;
    const maxDurationEnd = new Date(start);
    maxDurationEnd.setDate(start.getDate() + 1); // at most +1 calendar day (2 days total inclusive)
    return maxDurationEnd > dayAfterTomorrowLocal
      ? dayAfterTomorrowLocal
      : maxDurationEnd;
  };

  useEffect(() => {
    if (startDate && leaveType === "scheduled") {
      const end = new Date(startDate);
      end.setDate(end.getDate() + (numberOfDays - 1));
      setEndDate(end);
    } else if (startDate && leaveType === "emergency") {
      if (!endDate || endDate < startDate) {
        setEndDate(startDate);
      } else {
        const duration = calculateDaysDifferenceInclusive(startDate, endDate);
        if (duration > 2) {
          setEndDate(startDate);
        }
      }
    }
  }, [startDate, numberOfDays, leaveType]);

  const resetForm = () => {
    setLeaveType("scheduled");
    setStartDate(null);
    setNumberOfDays(1);
    setReason("");
    setComment("");
    setEndDate(null);
    setSelectedDoc(null);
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
    if (!reason || !reason.trim()) {
      pushToast({
        title: "Validation Error",
        message: "Please enter a reason for your leave request.",
        intent: "error",
      });
      return;
    }

    const pad = (n) => String(n).padStart(2, "0");
    const formattedStartDate = `${startDate.getFullYear()}-${pad(startDate.getMonth() + 1)}-${pad(startDate.getDate())}`;
    const targetEnd = endDate || startDate;
    const formattedEndDate = `${targetEnd.getFullYear()}-${pad(targetEnd.getMonth() + 1)}-${pad(targetEnd.getDate())}`;

    // Frontend validation: Check for duplicate or overlapping pending/approved leaves
    const activeLeaves = existingLeaves.filter(
      (l) => l.status === "pending" || l.status === "approved"
    );
    const conflictingLeave = activeLeaves.find((l) => {
      const lStart = String(l.startDate || "").slice(0, 10);
      const lEnd = String(l.endDate || l.startDate || "").slice(0, 10);
      if (!lStart) return false;
      return formattedStartDate <= lEnd && formattedEndDate >= lStart;
    });

    if (conflictingLeave) {
      const cStart = String(conflictingLeave.startDate || "").slice(0, 10);
      const cEnd = String(conflictingLeave.endDate || conflictingLeave.startDate || "").slice(0, 10);
      const isIdentical = formattedStartDate === cStart && formattedEndDate === cEnd;
      const conflictRange = cStart === cEnd ? cStart : `${cStart} to ${cEnd}`;
      const selectedRange = formattedStartDate === formattedEndDate ? formattedStartDate : `${formattedStartDate} to ${formattedEndDate}`;

      pushToast({
        title: isIdentical ? "Duplicate Leave Request" : "Overlapping Leave Request",
        message: isIdentical
          ? `You already have an active (${conflictingLeave.status}) leave request for ${conflictRange}. Duplicate leave requests are not permitted.`
          : `You already have an active (${conflictingLeave.status}) leave request for ${conflictRange}, which overlaps with your selected dates (${selectedRange}).`,
        intent: "error",
      });
      return;
    }

    // Emergency Leave specific duration & date validations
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
          message:
            "Emergency leave can be requested for today or the next 2 days only.",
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

    const emergencyDays = calculateDaysDifferenceInclusive(startDate, targetEnd);
    const formData = new FormData();
    formData.append("leaveType", leaveType);
    formData.append("startDate", formattedStartDate);
    formData.append("endDate", formattedEndDate);
    formData.append("reason", reason.trim());
    if (comment && comment.trim()) formData.append("comment", comment.trim());
    formData.append(
      "numberOfDays",
      leaveType === "scheduled" ? numberOfDays : emergencyDays
    );
    if (selectedDoc) {
      formData.append("document", selectedDoc);
    }

    try {
      await axios.post("/leaves", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });
      pushToast({
        title: "Leave Application Successful",
        message: "Your leave request has been submitted.",
        intent: "success",
      });
      if (onLeaveApplied) onLeaveApplied();
      window.dispatchEvent(new CustomEvent("leaveStatusUpdated"));
      onClose();
      resetForm();
    } catch (error) {
      const errorMessage =
        error.response?.data?.detailedError ||
        error.response?.data?.message ||
        error.message ||
        "Failed to submit leave request.";
      pushToast({
        title: "Error",
        message: errorMessage,
        intent: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const getLeavePeriodText = () => {
    if (!startDate) return "";
    const start = startDate.toLocaleDateString("en-IN");
    if (leaveType === "scheduled" && numberOfDays > 1 && endDate) {
      const end = endDate.toLocaleDateString("en-IN");
      return `The leave starts from ${start} and ends on ${end}.`;
    }
    if (leaveType === "emergency") {
      const targetEnd = endDate || startDate;
      const duration = calculateDaysDifferenceInclusive(startDate, targetEnd);
      if (duration > 1 && targetEnd) {
        const end = targetEnd.toLocaleDateString("en-IN");
        return `Emergency leave for ${duration} days (${start} to ${end}).`;
      }
      return `Emergency leave for 1 day on ${start}.`;
    }
    return `Applying for leave on ${start}.`;
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center p-4 z-50"
          onClick={onClose}
        >
          <motion.div
            initial={{ y: -50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -50, opacity: 0 }}
            className="bg-white rounded-lg shadow-xl w-full max-w-md p-6 relative max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={onClose}
              className="absolute top-3 right-3 text-gray-400 hover:text-gray-600"
            >
              <X size={20} />
            </button>
            <h2 className="text-2xl font-bold text-gray-800 mb-6 text-center">
              Request Leave
            </h2>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Leave Type Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Select Leave Type
                </label>
                <div className="flex space-x-4">
                  <label className="inline-flex items-center">
                    <input
                      type="radio"
                      className="form-radio text-indigo-600"
                      name="leaveType"
                      value="scheduled"
                      checked={leaveType === "scheduled"}
                      onChange={() => {
                        setLeaveType("scheduled");
                        setStartDate(null);
                        setEndDate(null);
                        setNumberOfDays(1);
                      }}
                    />
                    <span className="ml-2">Scheduled Leave</span>
                  </label>
                  <label className="inline-flex items-center">
                    <input
                      type="radio"
                      className="form-radio text-indigo-600"
                      name="leaveType"
                      value="emergency"
                      checked={leaveType === "emergency"}
                      onChange={() => {
                        setLeaveType("emergency");
                        setStartDate(todayLocal);
                        setEndDate(todayLocal);
                      }}
                    />
                    <span className="ml-2">Emergency Leave</span>
                  </label>
                </div>
              </div>

              {leaveType === "scheduled" && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-4 overflow-hidden"
                >
                  <p className="flex items-center text-sm text-blue-600 bg-blue-50 p-3 rounded-md">
                    <Info size={16} className="mr-2 shrink-0" />
                    Scheduled leave needs to be scheduled at least one week in
                    advance.
                  </p>
                  <div>
                    <label
                      htmlFor="numberOfDays"
                      className="block text-sm font-medium text-gray-700"
                    >
                      No. of days
                    </label>
                    <select
                      id="numberOfDays"
                      className="mt-1 block w-full pl-3 pr-10 py-2 text-base border border-gray-400 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md"
                      value={numberOfDays}
                      onChange={(e) =>
                        setNumberOfDays(parseInt(e.target.value))
                      }
                    >
                      {[...Array(10)].map((_, i) => (
                        <option key={i + 1} value={i + 1}>
                          {i + 1}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="startDate"
                      className="block text-sm font-medium text-gray-700"
                    >
                      Start Date
                    </label>
                    <DatePicker
                      selected={startDate}
                      onChange={(date) => setStartDate(date)}
                      dateFormat="yyyy/MM/dd"
                      minDate={
                        new Date(new Date().setDate(new Date().getDate() + 7))
                      }
                      className="mt-1 block w-full pl-3 pr-10 py-2 text-base border border-gray-400 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md"
                      placeholderText="Select start date"
                    />
                    {startDate && (
                      <p className="mt-2 text-sm text-gray-500">
                        {getLeavePeriodText()}
                      </p>
                    )}
                  </div>
                </motion.div>
              )}

              {leaveType === "emergency" && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-4 overflow-hidden"
                >
                  <p className="flex items-center text-sm text-red-600 bg-red-50 p-3 rounded-md">
                    <Info size={16} className="mr-2 shrink-0" />
                    Emergency leave can be requested for today or the next 2 days only. Maximum leave duration is 2 days.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="emergencyStartDate"
                        className="block text-sm font-medium text-gray-700 mb-1"
                      >
                        Start Date
                      </label>
                      <DatePicker
                        id="emergencyStartDate"
                        selected={startDate}
                        onChange={(date) => {
                          setStartDate(date);
                          if (date) {
                            if (!endDate || endDate < date) {
                              setEndDate(date);
                            } else {
                              const days = calculateDaysDifferenceInclusive(date, endDate);
                              if (days > 2) {
                                setEndDate(date);
                              }
                            }
                          }
                        }}
                        dateFormat="yyyy/MM/dd"
                        minDate={todayLocal}
                        maxDate={dayAfterTomorrowLocal}
                        className="block w-full px-3 py-2 text-base border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                        placeholderText="Select start date"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="emergencyEndDate"
                        className="block text-sm font-medium text-gray-700 mb-1"
                      >
                        End Date
                      </label>
                      <DatePicker
                        id="emergencyEndDate"
                        selected={endDate}
                        onChange={(date) => setEndDate(date)}
                        dateFormat="yyyy/MM/dd"
                        minDate={startDate ? startDate : todayLocal}
                        maxDate={getEmergencyMaxEndDate(startDate)}
                        className="block w-full px-3 py-2 text-base border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                        placeholderText="Select end date"
                      />
                    </div>
                  </div>

                  {startDate && (
                    <p className="text-sm text-gray-500">
                      {getLeavePeriodText()}
                    </p>
                  )}
                </motion.div>
              )}

              <div>
                <label
                  htmlFor="reason"
                  className="block text-sm font-medium text-gray-700"
                >
                  Reason <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  id="reason"
                  className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="comment"
                  className="block text-sm font-medium text-gray-700"
                >
                  Comment (Optional)
                </label>
                <textarea
                  id="comment"
                  rows="3"
                  className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                ></textarea>
              </div>

              {leaveType === "emergency" && (
                <p className="flex items-center text-xs text-gray-500 bg-gray-50 p-3 rounded-md">
                  <Info size={14} className="mr-1 shrink-0" />
                  This leave window will be open and you need to submit proper
                  documents for this leave after the completion of this leave.
                </p>
              )}

              {/* Optional Supporting Document */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Supporting Document (Optional PDF or Image, Max 5MB)
                </label>
                <div className="flex items-center gap-3">
                  <label
                    htmlFor="leave-doc-file"
                    className="cursor-pointer px-3 py-2 border border-gray-300 rounded-md text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 flex items-center gap-1.5 transition"
                  >
                    <Upload size={14} />
                    {selectedDoc ? "Change File" : "Attach Document"}
                  </label>
                  <input
                    id="leave-doc-file"
                    type="file"
                    className="sr-only"
                    accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
                    onChange={(e) => {
                      const file = e.target.files[0];
                      if (file) {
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
                            message:
                              "Only PDF, JPEG, PNG, and WebP files are allowed.",
                            intent: "error",
                          });
                          return;
                        }
                        if (file.size > 5 * 1024 * 1024) {
                          pushToast({
                            title: "File Too Large",
                            message: "File must be under 5MB.",
                            intent: "error",
                          });
                          return;
                        }
                        setSelectedDoc(file);
                      }
                    }}
                  />
                  {selectedDoc && (
                    <div className="flex items-center gap-1.5 text-xs text-emerald-700 font-medium truncate">
                      <FileText size={14} className="shrink-0" />
                      <span className="truncate max-w-[200px]">{selectedDoc.name}</span>
                      <button
                        type="button"
                        onClick={() => setSelectedDoc(null)}
                        className="text-slate-400 hover:text-red-500 ml-1"
                      >
                        <X size={13} />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <button
                type="submit"
                className="w-full bg-indigo-600 text-white py-2 px-4 rounded-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50"
                disabled={loading || !startDate || !reason}
              >
                {loading ? "Submitting..." : "Submit Leave Request"}
              </button>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default LeaveRequestModal;

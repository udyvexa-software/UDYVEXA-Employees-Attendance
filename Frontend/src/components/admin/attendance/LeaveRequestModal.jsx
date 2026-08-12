import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Calendar as CalendarIcon, Clock, Info } from "lucide-react";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import axios from "../../../axiosConfig";
import { useToast } from "./Toast";

const LeaveRequestModal = ({ isOpen, onClose, onLeaveApplied }) => {
  const { pushToast } = useToast();
  const [leaveType, setLeaveType] = useState("scheduled");
  const [startDate, setStartDate] = useState(null);
  const [numberOfDays, setNumberOfDays] = useState(1);
  const [reason, setReason] = useState("");
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(false);
  const [endDate, setEndDate] = useState(null);

  useEffect(() => {
    if (startDate && leaveType === "scheduled") {
      const end = new Date(startDate);
      end.setDate(end.getDate() + (numberOfDays - 1));
      setEndDate(end);
    } else {
      setEndDate(startDate);
    }
  }, [startDate, numberOfDays, leaveType]);

  const resetForm = () => {
    setLeaveType("scheduled");
    setStartDate(null);
    setNumberOfDays(1);
    setReason("");
    setComment("");
    setEndDate(null);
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

    setLoading(true);

    const pad = (n) => String(n).padStart(2, "0");
    const formattedStartDate = `${startDate.getFullYear()}-${pad(startDate.getMonth() + 1)}-${pad(startDate.getDate())}`;
    const targetEnd = endDate || startDate;
    const formattedEndDate = `${targetEnd.getFullYear()}-${pad(targetEnd.getMonth() + 1)}-${pad(targetEnd.getDate())}`;

    const leaveData = {
      leaveType,
      startDate: formattedStartDate,
      endDate: formattedEndDate,
      reason: reason.trim(),
      comment: comment ? comment.trim() : undefined,
      numberOfDays: leaveType === "scheduled" ? numberOfDays : 1,
    };

    try {
      await axios.post("/leaves", leaveData);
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
            className="bg-white rounded-lg shadow-xl w-full max-w-md p-6 relative"
            onClick={(e) => e.stopPropagation()} // Prevent closing when clicking inside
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
                      onChange={() => setLeaveType("scheduled")}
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
                      onChange={() => setLeaveType("emergency")}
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
                    <Info size={16} className="mr-2" />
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
                      } // Min 1 week from today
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
                    <Info size={16} className="mr-2" />
                    Emergency leave can start from today or tomorrow. Documents
                    may be required later.
                  </p>
                  <div>
                    <label
                      htmlFor="emergencyStartDate"
                      className="block text-sm font-medium text-gray-700"
                    >
                      Start Date
                    </label>
                    <DatePicker
                      selected={startDate}
                      onChange={(date) => setStartDate(date)}
                      dateFormat="yyyy/MM/dd"
                      minDate={new Date()} // Today
                      maxDate={
                        new Date(new Date().setDate(new Date().getDate() + 1))
                      } // Tomorrow
                      className="mt-1 block w-full pl-3 pr-10 py-2 text-base border border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md"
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
                  <Info size={14} className="mr-1" />
                  This leave window will be open and you need to submit proper
                  documents for this leave after the completion of this leave.
                </p>
              )}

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

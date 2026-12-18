import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import axios from "../../../axiosConfig";
import SearchableDropdown from "../attendance/SearchableDropdown";
import {
  X,
  Clock,
  Send,
  Sparkles,
  Pencil,
  Calendar,
  UserCheck,
  AlertCircle,
  Loader2,
  ArrowRight,
  Flag,
} from "lucide-react";

const STATUS_OPTIONS = ["Pending", "In Progress", "Completed", "Delayed"];

const formatLocalDateInput = (val) => {
  if (!val) return "";
  const d = new Date(val);
  if (isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-CA");
};

const formatLocalTimeInput = (val) => {
  if (!val) return "";
  const d = new Date(val);
  if (isNaN(d.getTime())) return "";
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
};

const PRIORITY_OPTIONS = [
  {
    value: "Low",
    label: "Low",
    dot: "bg-emerald-500",
    activeText: "text-emerald-800",
    activeBg: "bg-emerald-50 border-emerald-200",
  },
  {
    value: "Medium",
    label: "Medium",
    dot: "bg-amber-400",
    activeText: "text-amber-800",
    activeBg: "bg-amber-50 border-amber-200",
  },
  {
    value: "High",
    label: "High",
    dot: "bg-rose-500",
    activeText: "text-rose-800",
    activeBg: "bg-rose-50 border-rose-200",
  },
];

const DELIVERY_OPTIONS = [
  {
    value: "immediate",
    title: "Send Immediately",
    subtitle: "Notify assignee right away",
    icon: Send,
  },
  {
    value: "scheduled",
    title: "Schedule for Later",
    subtitle: "Pick future date & time",
    icon: Clock,
  },
];

const CreateTaskModal = ({
  isOpen,
  onClose,
  onTaskCreated,
  onTaskUpdated,
  loggedInAdminName,
  admin,
  existingTask = null,
}) => {
  const isEditMode = Boolean(existingTask);
  const isAlreadyDispatched = isEditMode && existingTask?.status !== "SCHEDULED";

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [assignedTo, setAssignedTo] = useState(null);
  const [dueDate, setDueDate] = useState("");
  const [priority, setPriority] = useState("Low");
  const [status, setStatus] = useState("Pending");
  const [deliveryType, setDeliveryType] = useState("immediate");
  const [scheduleDate, setScheduleDate] = useState("");
  const [scheduleTime, setScheduleTime] = useState("");
  const [formError, setFormError] = useState("");
  const [admins, setAdmins] = useState([]);
  const [isCreating, setIsCreating] = useState(false);

  const todayDateString = new Date().toISOString().split("T")[0];

  useEffect(() => {
    const fetchAdmins = async () => {
      try {
        const endpoint =
          admin?.role === "Supreme" ? "/admin/all" : "/admin/subordinates";
        const res = await axios.get(endpoint);
        const list = Array.isArray(res.data?.data)
          ? res.data.data
          : Array.isArray(res.data)
          ? res.data
          : [];
        const seen = new Set();
        const options = [];
        list.forEach((a) => {
          const adminId = String(a._id || a.id || "").trim();
          if (adminId && !seen.has(adminId)) {
            seen.add(adminId);
            options.push({
              value: adminId,
              label: a.name,
            });
          }
        });
        setAdmins(options);
      } catch (err) {
        console.error("Failed to fetch admins", err);
      }
    };
    if (isOpen && admin) {
      fetchAdmins();
    }
  }, [isOpen, admin]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !isCreating) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isCreating, onClose]);

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setAssignedTo(null);
    setDueDate("");
    setPriority("Low");
    setStatus("Pending");
    setDeliveryType("immediate");
    setScheduleDate("");
    setScheduleTime("");
    setFormError("");
  };

  useEffect(() => {
    if (!isOpen) return;
    if (existingTask) {
      const assignedToId = String(
        existingTask.assignedTo?._id ||
          existingTask.assignedTo?.id ||
          (typeof existingTask.assignedTo === "string" ? existingTask.assignedTo : "")
      ).trim();
      const assignedToName = existingTask.assignedTo?.name || "";

      setTitle(existingTask.title || "");
      setDescription(existingTask.description || "");
      setAssignedTo(
        assignedToId ? { value: assignedToId, label: assignedToName } : null
      );
      setDueDate(formatLocalDateInput(existingTask.dueDate));
      setPriority(existingTask.priority || "Low");
      setStatus(
        existingTask.status && existingTask.status !== "SCHEDULED"
          ? existingTask.status
          : "Pending"
      );

      const initialDelivery =
        existingTask.status === "SCHEDULED"
          ? "scheduled"
          : existingTask.deliveryType || "immediate";
      setDeliveryType(initialDelivery);
      setScheduleDate(
        existingTask.scheduledAt
          ? formatLocalDateInput(existingTask.scheduledAt)
          : ""
      );
      setScheduleTime(
        existingTask.scheduledAt
          ? formatLocalTimeInput(existingTask.scheduledAt)
          : ""
      );
      setFormError("");
    } else {
      resetForm();
    }
  }, [isOpen, existingTask]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isCreating) return;
    setFormError("");

    if (!title.trim() || !description.trim()) {
      setFormError("Please enter both a task title and description.");
      return;
    }

    if (!assignedTo?.value) {
      setFormError("Please select a team member to assign this task to.");
      return;
    }

    if (!dueDate) {
      setFormError("Please select a due date.");
      return;
    }

    if (!isAlreadyDispatched && deliveryType === "scheduled") {
      if (!scheduleDate || !scheduleTime) {
        setFormError("Please select both Date and Time for scheduled delivery.");
        return;
      }

      const scheduledDateTime = new Date(`${scheduleDate}T${scheduleTime}`);
      if (isNaN(scheduledDateTime.getTime())) {
        setFormError("Invalid date or time selected.");
        return;
      }

      if (scheduledDateTime.getTime() <= Date.now()) {
        setFormError("Scheduled date and time must be strictly in the future.");
        return;
      }
    }

    setIsCreating(true);
    try {
      const scheduledAtIso =
        !isAlreadyDispatched && deliveryType === "scheduled"
          ? new Date(`${scheduleDate}T${scheduleTime}`).toISOString()
          : undefined;
      const taskPayload = {
        title: title.trim(),
        description: description.trim(),
        assignedTo: assignedTo.value,
        dueDate,
        priority,
        deliveryType: isAlreadyDispatched ? undefined : deliveryType,
        scheduleDate:
          !isAlreadyDispatched && deliveryType === "scheduled"
            ? scheduleDate
            : undefined,
        scheduleTime:
          !isAlreadyDispatched && deliveryType === "scheduled"
            ? scheduleTime
            : undefined,
        scheduledAt: scheduledAtIso,
        ...(isAlreadyDispatched ? { status } : {}),
      };

      if (isEditMode) {
        const taskId = existingTask._id || existingTask.id;
        const res = await axios.put(`/tasks/${taskId}`, taskPayload);
        const updatedTask = res.data?.task || res.data;
        if (onTaskUpdated) {
          onTaskUpdated(updatedTask);
        }
      } else {
        const res = await axios.post("/tasks", taskPayload);
        if (onTaskCreated) {
          onTaskCreated(res.data);
        }
      }
      resetForm();
      onClose();
    } catch (err) {
      console.error(
        isEditMode ? "Failed to update task" : "Failed to create task",
        err
      );
      setFormError(
        err.response?.data?.message ||
          (isEditMode ? "Failed to update task" : "Failed to create task")
      );
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="create-task-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center z-50 p-3 sm:p-6 overflow-y-auto"
          onClick={() => {
            if (!isCreating) onClose();
          }}
        >
          <motion.div
            key="create-task-dialog"
            initial={{ opacity: 0, scale: 0.94, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ type: "spring", stiffness: 360, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-visible relative border border-slate-200/80 my-auto"
          >
            {/* DEEP NAVY COMMAND HEADER */}
            <div className="relative overflow-hidden rounded-t-2xl bg-gradient-to-r from-[#092344] via-[#102B50] to-[#153969] px-5 sm:px-6 py-4 text-white">
              <div className="absolute right-0 top-0 bottom-0 w-56 bg-gradient-to-l from-[#1677E8]/20 to-transparent pointer-events-none" />
              <div className="relative z-10 flex items-start justify-between gap-3">
                <div className="flex items-center gap-3.5 min-w-0">
                  <motion.div
                    initial={{ rotate: -8, scale: 0.9 }}
                    animate={{ rotate: 0, scale: 1 }}
                    transition={{ type: "spring", stiffness: 300, damping: 18 }}
                    className="w-10 h-10 rounded-xl bg-[#1677E8] flex items-center justify-center shadow-md shadow-blue-950/30 shrink-0"
                  >
                    {isEditMode ? (
                      <Pencil className="w-5 h-5 text-white" />
                    ) : (
                      <Sparkles className="w-5 h-5 text-white" />
                    )}
                  </motion.div>
                  <div className="min-w-0">
                    <h2 className="text-base sm:text-lg font-bold tracking-tight text-white">
                      {isEditMode ? "Edit Task" : "Create & Dispatch Task"}
                    </h2>
                    <p className="text-xs text-sky-200/90 mt-0.5 truncate">
                      {isEditMode
                        ? "Update deliverable brief, assignee, priority, or status"
                        : "Configure deliverable brief, priority tier, and delivery schedule"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {loggedInAdminName && (
                    <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-medium text-sky-100">
                      <UserCheck className="w-3.5 h-3.5 text-sky-300" />
                      <span>By {loggedInAdminName}</span>
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={onClose}
                    disabled={isCreating}
                    aria-label="Close modal"
                    className="p-1.5 text-sky-200 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </div>

            {/* FORM BODY */}
            <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4">
              {/* Deliverable Title & Description */}
              <div className="space-y-3.5">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label
                      htmlFor="create-task-title"
                      className="text-xs font-bold text-[#102B50] uppercase tracking-wider"
                    >
                      Task Title <span className="text-rose-500">*</span>
                    </label>
                    <span className="text-[11px] text-slate-400 tabular-nums">
                      {title.length}/100
                    </span>
                  </div>
                  <input
                    id="create-task-title"
                    name="title"
                    type="text"
                    maxLength={100}
                    placeholder="e.g. Build Real-Time Analytics Endpoint"
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      if (formError) setFormError("");
                    }}
                    className="w-full h-10 px-3.5 py-2 text-sm bg-slate-50/70 focus:bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#1677E8]/20 focus:border-[#1677E8] outline-none transition-all placeholder:text-slate-400 text-slate-800 font-medium"
                    required
                  />
                </div>

                <div>
                  <label
                    htmlFor="create-task-description"
                    className="text-xs font-bold text-[#102B50] uppercase tracking-wider block mb-1"
                  >
                    Deliverable Brief <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    id="create-task-description"
                    name="description"
                    rows={3}
                    placeholder="Outline acceptance criteria, scope, and links..."
                    value={description}
                    onChange={(e) => {
                      setDescription(e.target.value);
                      if (formError) setFormError("");
                    }}
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50/70 focus:bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#1677E8]/20 focus:border-[#1677E8] outline-none transition-all resize-none placeholder:text-slate-400 text-slate-800"
                    required
                  />
                </div>
              </div>

              {/* Ownership & Due Date */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="create-task-assigned-to"
                    className="text-xs font-bold text-[#102B50] uppercase tracking-wider block mb-1"
                  >
                    Assign To <span className="text-rose-500">*</span>
                  </label>
                  <SearchableDropdown
                    options={admins}
                    value={assignedTo}
                    onChange={(val) => {
                      setAssignedTo(val);
                      if (formError) setFormError("");
                    }}
                    placeholder="Select team member"
                  />
                </div>

                <div>
                  <label
                    htmlFor="create-task-due-date"
                    className="text-xs font-bold text-[#102B50] uppercase tracking-wider block mb-1"
                  >
                    Due Date <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Calendar className="w-4 h-4 text-[#1677E8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="create-task-due-date"
                      name="dueDate"
                      type="date"
                      value={dueDate}
                      onChange={(e) => {
                        setDueDate(e.target.value);
                        if (formError) setFormError("");
                      }}
                      className="w-full h-10 pl-9 pr-3 py-2 text-sm bg-slate-50/70 focus:bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#1677E8]/20 focus:border-[#1677E8] outline-none transition-all text-slate-800"
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Animated Segmented Priority Selector */}
              <div>
                <label className="text-xs font-bold text-[#102B50] uppercase tracking-wider flex items-center gap-1.5 mb-1.5">
                  <Flag className="w-3.5 h-3.5 text-[#1677E8]" />
                  <span>Priority Tier</span>
                </label>
                <div className="grid grid-cols-3 gap-2 p-1 bg-slate-100/90 rounded-xl border border-slate-200/70">
                  {PRIORITY_OPTIONS.map((opt) => {
                    const active = priority === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setPriority(opt.value)}
                        className={`relative py-2 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer flex items-center justify-center gap-2 ${
                          active
                            ? opt.activeText
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="create-task-priority-pill"
                            transition={{
                              type: "spring",
                              stiffness: 420,
                              damping: 30,
                            }}
                            className={`absolute inset-0 rounded-lg border shadow-2xs ${opt.activeBg}`}
                          />
                        )}
                        <span className={`relative z-10 w-2 h-2 rounded-full ${opt.dot}`} />
                        <span className="relative z-10">{opt.label} Priority</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Status Selector (Edit mode for dispatched tasks) */}
              {isAlreadyDispatched && (
                <div>
                  <label
                    htmlFor="edit-task-status"
                    className="text-xs font-bold text-[#102B50] uppercase tracking-wider block mb-1.5"
                  >
                    Task Status
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {STATUS_OPTIONS.map((opt) => {
                      const active = status === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setStatus(opt)}
                          className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                            active
                              ? "bg-[#EAF3FF] border-[#1677E8] text-[#102B50] shadow-2xs"
                              : "bg-slate-50/70 border-slate-200 text-slate-600 hover:bg-white hover:border-slate-300"
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Animated Delivery Mode Switcher */}
              {isAlreadyDispatched ? (
                <div className="px-4 py-3 bg-[#F8FAFC] rounded-xl border border-slate-200/80 flex items-center justify-between gap-3">
                  <div>
                    <span className="text-xs font-bold text-[#102B50] uppercase tracking-wider block">
                      Delivery Mode
                    </span>
                    <span className="text-[11px] text-slate-500">
                      This task has already been dispatched to the assignee.
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200/80 shrink-0">
                    <Send className="w-3.5 h-3.5" />
                    <span>
                      {existingTask?.deliveryType === "scheduled"
                        ? "Scheduled (Sent)"
                        : "Immediate"}
                    </span>
                  </span>
                </div>
              ) : (
                <div className="p-4 bg-[#F8FAFC] rounded-xl border border-slate-200/80 space-y-3">
                <label className="text-xs font-bold text-[#102B50] block uppercase tracking-wider">
                  Delivery Mode <span className="text-rose-500">*</span>
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {DELIVERY_OPTIONS.map((opt) => {
                    const Icon = opt.icon;
                    const active = deliveryType === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => {
                          setDeliveryType(opt.value);
                          setFormError("");
                        }}
                        className={`relative text-left rounded-xl p-3 border transition-colors cursor-pointer flex items-center gap-3 ${
                          active
                            ? "border-[#1677E8] text-[#102B50]"
                            : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="create-task-delivery-pill"
                            transition={{
                              type: "spring",
                              stiffness: 400,
                              damping: 30,
                            }}
                            className="absolute inset-0 rounded-xl bg-[#EAF3FF] border border-[#1677E8]/40"
                          />
                        )}
                        <span
                          className={`relative z-10 w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                            active
                              ? "bg-[#1677E8] text-white"
                              : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                        </span>
                        <span className="relative z-10 min-w-0">
                          <span className="block text-xs font-bold leading-tight">
                            {opt.title}
                          </span>
                          <span className="block text-[11px] text-slate-500 mt-0.5 truncate">
                            {opt.subtitle}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>

                <AnimatePresence initial={false}>
                  {deliveryType === "scheduled" && (
                    <motion.div
                      key="scheduled-fields"
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.22, ease: "easeInOut" }}
                      className="overflow-hidden"
                    >
                      <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div>
                          <label
                            htmlFor="create-task-schedule-date"
                            className="text-xs font-semibold text-slate-700 block mb-1"
                          >
                            Schedule Date <span className="text-rose-500">*</span>
                          </label>
                          <input
                            id="create-task-schedule-date"
                            name="scheduleDate"
                            type="date"
                            min={todayDateString}
                            value={scheduleDate}
                            onChange={(e) => {
                              setScheduleDate(e.target.value);
                              setFormError("");
                            }}
                            className="w-full h-10 px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#1677E8]/20 focus:border-[#1677E8] outline-none transition-all"
                            required={deliveryType === "scheduled"}
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="create-task-schedule-time"
                            className="text-xs font-semibold text-slate-700 block mb-1"
                          >
                            Schedule Time <span className="text-rose-500">*</span>
                          </label>
                          <input
                            id="create-task-schedule-time"
                            name="scheduleTime"
                            type="time"
                            value={scheduleTime}
                            onChange={(e) => {
                              setScheduleTime(e.target.value);
                              setFormError("");
                            }}
                            className="w-full h-10 px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#1677E8]/20 focus:border-[#1677E8] outline-none transition-all"
                            required={deliveryType === "scheduled"}
                          />
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
              )}

              {/* Animated Inline Error Alert */}
              <AnimatePresence>
                {formError && (
                  <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2 font-medium"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                    <span>{formError}</span>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* LIVE DISPATCH FOOTER */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-slate-200/80">
                <div className="text-[11px] text-slate-500 flex items-center gap-1.5 min-w-0">
                  <span className="w-2 h-2 rounded-full bg-[#1677E8] shrink-0" />
                  <span className="truncate">
                    {assignedTo?.label ? `${assignedTo.label} • ` : ""}
                    {priority} Priority &bull;{" "}
                    {deliveryType === "scheduled"
                      ? scheduleDate && scheduleTime
                        ? `Scheduled ${scheduleDate} ${scheduleTime}`
                        : "Scheduled"
                      : "Immediate Dispatch"}
                  </span>
                </div>

                <div className="flex items-center justify-end gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={onClose}
                    disabled={isCreating}
                    className="px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-xl text-xs sm:text-sm font-semibold hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isCreating}
                    className="px-5 py-2 bg-gradient-to-r from-[#1677E8] to-[#0e5ec2] hover:from-[#1264c9] hover:to-[#0b4ea3] text-white rounded-xl text-xs sm:text-sm font-semibold transition-all shadow-sm hover:shadow-md hover:shadow-blue-500/20 disabled:opacity-50 inline-flex items-center gap-2 cursor-pointer active:scale-[0.98]"
                  >
                    {isCreating ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>
                          {isEditMode
                            ? "Saving..."
                            : deliveryType === "scheduled"
                            ? "Scheduling..."
                            : "Sending..."}
                        </span>
                      </>
                    ) : (
                      <>
                        <span>
                          {isEditMode
                            ? "Save Changes"
                            : deliveryType === "scheduled"
                            ? "Schedule Task"
                            : "Send Task"}
                        </span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default CreateTaskModal;

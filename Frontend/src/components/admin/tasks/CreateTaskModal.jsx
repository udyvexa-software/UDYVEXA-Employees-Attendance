import React, { useState, useEffect } from "react";
import axios from "../../../axiosConfig";
import SearchableDropdown from "../attendance/SearchableDropdown";
import { X, Clock, Send } from "lucide-react";

const CreateTaskModal = ({
  isOpen,
  onClose,
  onTaskCreated,
  loggedInAdminName,
  admin
}) => {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [assignedTo, setAssignedTo] = useState(null);
  const [dueDate, setDueDate] = useState("");
  const [priority, setPriority] = useState("Low");
  const [deliveryType, setDeliveryType] = useState("immediate");
  const [scheduleDate, setScheduleDate] = useState("");
  const [scheduleTime, setScheduleTime] = useState("");
  const [scheduleError, setScheduleError] = useState("");
  const [admins, setAdmins] = useState([]);
  const [isCreating, setIsCreating] = useState(false);

  const todayDateString = new Date().toISOString().split("T")[0];

  useEffect(() => {
    const fetchAdmins = async () => {
      try {
        const endpoint = admin?.role === "Supreme" ? "/admin/all" : "/admin/subordinates";
        const res = await axios.get(endpoint);
        const list = Array.isArray(res.data?.data) ? res.data.data : Array.isArray(res.data) ? res.data : [];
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isCreating) return;
    setScheduleError("");

    if (!assignedTo?.value) {
      alert("Please select a team member to assign this task to.");
      return;
    }

    if (deliveryType === "scheduled") {
      if (!scheduleDate || !scheduleTime) {
        setScheduleError("Please select both Date and Time for scheduled delivery.");
        return;
      }

      const scheduledDateTime = new Date(`${scheduleDate}T${scheduleTime}`);
      if (isNaN(scheduledDateTime.getTime())) {
        setScheduleError("Invalid date or time selected.");
        return;
      }

      if (scheduledDateTime.getTime() <= Date.now()) {
        setScheduleError("Scheduled date and time must be strictly in the future.");
        return;
      }
    }

    setIsCreating(true);
    try {
      const scheduledAtIso = deliveryType === "scheduled" ? new Date(`${scheduleDate}T${scheduleTime}`).toISOString() : undefined;
      const newTask = {
        title,
        description,
        assignedTo: assignedTo.value,
        dueDate,
        priority,
        deliveryType,
        scheduleDate: deliveryType === "scheduled" ? scheduleDate : undefined,
        scheduleTime: deliveryType === "scheduled" ? scheduleTime : undefined,
        scheduledAt: scheduledAtIso,
      };

      const res = await axios.post("/tasks", newTask);
      onTaskCreated(res.data);
      onClose();
      // Reset form
      setTitle("");
      setDescription("");
      setAssignedTo(null);
      setDueDate("");
      setPriority("Low");
      setDeliveryType("immediate");
      setScheduleDate("");
      setScheduleTime("");
      setScheduleError("");
    } catch (err) {
      console.error("Failed to create task", err);
      const errMsg = err.response?.data?.message || "Failed to create task";
      if (deliveryType === "scheduled") {
        setScheduleError(errMsg);
      } else {
        alert(errMsg);
      }
    } finally {
      setIsCreating(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 sm:p-6 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-visible relative border border-slate-200 animate-in fade-in zoom-in-95 duration-200 my-auto">
        {/* HEADER */}
        <div className="flex justify-between items-center px-6 py-4 border-b border-slate-200 bg-slate-50/50 rounded-t-2xl">
          <div>
            <h2 className="text-xl font-bold text-slate-800">Create Task</h2>
            <p className="text-xs text-slate-500 mt-0.5">Assign or schedule a task for your team members</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* FORM */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label htmlFor="create-task-title" className="text-xs font-semibold text-slate-700 block mb-1">
              Title <span className="text-red-500">*</span>
            </label>
            <input
              id="create-task-title"
              name="title"
              type="text"
              placeholder="e.g. Design Landing Page"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full h-10 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all placeholder:text-slate-400"
              required
            />
          </div>

          <div>
            <label htmlFor="create-task-description" className="text-xs font-semibold text-slate-700 block mb-1">
              Description <span className="text-red-500">*</span>
            </label>
            <textarea
              id="create-task-description"
              name="description"
              rows={3}
              placeholder="Detailed task description..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all resize-none placeholder:text-slate-400"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="create-task-assigned-to" className="text-xs font-semibold text-slate-700 block mb-1">
                Assign To <span className="text-red-500">*</span>
              </label>
              <SearchableDropdown
                options={admins}
                value={assignedTo}
                onChange={setAssignedTo}
                placeholder="Select team member"
              />
            </div>
            <div>
              <label htmlFor="create-task-assigned-by" className="text-xs font-semibold text-slate-700 block mb-1">
                Assigned By
              </label>
              <input
                id="create-task-assigned-by"
                name="assignedBy"
                type="text"
                value={loggedInAdminName || ""}
                className="w-full h-10 px-3 py-2 text-sm bg-slate-100 text-slate-500 border border-slate-200 rounded-lg cursor-not-allowed"
                disabled
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="create-task-due-date" className="text-xs font-semibold text-slate-700 block mb-1">
                Due Date <span className="text-red-500">*</span>
              </label>
              <input
                id="create-task-due-date"
                name="dueDate"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full h-10 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all"
                required
              />
            </div>
            <div>
              <label htmlFor="create-task-priority" className="text-xs font-semibold text-slate-700 block mb-1">
                Priority
              </label>
              <select
                id="create-task-priority"
                name="priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full h-10 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all"
              >
                <option value="Low">Low Priority</option>
                <option value="Medium">Medium Priority</option>
                <option value="High">High Priority</option>
              </select>
            </div>
          </div>

          {/* DELIVERY SECTION */}
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/80 space-y-3">
            <label className="text-xs font-bold text-slate-700 block uppercase tracking-wider">
              Delivery <span className="text-red-500">*</span>
            </label>
            <div className="flex flex-wrap items-center gap-6">
              <label className="flex items-center gap-2 cursor-pointer text-sm font-medium text-slate-700">
                <input
                  type="radio"
                  name="deliveryType"
                  value="immediate"
                  checked={deliveryType === "immediate"}
                  onChange={() => {
                    setDeliveryType("immediate");
                    setScheduleError("");
                  }}
                  className="w-4 h-4 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                />
                <Send className="w-4 h-4 text-indigo-600" />
                <span>Send Immediately</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer text-sm font-medium text-slate-700">
                <input
                  type="radio"
                  name="deliveryType"
                  value="scheduled"
                  checked={deliveryType === "scheduled"}
                  onChange={() => setDeliveryType("scheduled")}
                  className="w-4 h-4 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                />
                <Clock className="w-4 h-4 text-indigo-600" />
                <span>Schedule for Later</span>
              </label>
            </div>

            {deliveryType === "scheduled" && (
              <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-4 animate-in fade-in duration-200">
                <div>
                  <label htmlFor="create-task-schedule-date" className="text-xs font-semibold text-slate-700 block mb-1">
                    Schedule Date <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="create-task-schedule-date"
                    name="scheduleDate"
                    type="date"
                    min={todayDateString}
                    value={scheduleDate}
                    onChange={(e) => {
                      setScheduleDate(e.target.value);
                      setScheduleError("");
                    }}
                    className="w-full h-10 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all"
                    required={deliveryType === "scheduled"}
                  />
                </div>
                <div>
                  <label htmlFor="create-task-schedule-time" className="text-xs font-semibold text-slate-700 block mb-1">
                    Schedule Time <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="create-task-schedule-time"
                    name="scheduleTime"
                    type="time"
                    value={scheduleTime}
                    onChange={(e) => {
                      setScheduleTime(e.target.value);
                      setScheduleError("");
                    }}
                    className="w-full h-10 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all"
                    required={deliveryType === "scheduled"}
                  />
                </div>
              </div>
            )}

            {scheduleError && (
              <p className="text-xs font-semibold text-red-600 mt-1">{scheduleError}</p>
            )}
          </div>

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
              type="submit"
              disabled={isCreating}
              className="px-5 py-2 bg-indigo-600 text-white rounded-lg text-sm font-semibold hover:bg-indigo-700 transition-colors shadow-sm disabled:opacity-50"
            >
              {isCreating
                ? deliveryType === "scheduled"
                  ? "Scheduling..."
                  : "Sending..."
                : deliveryType === "scheduled"
                ? "Schedule Task"
                : "Send Task"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateTaskModal;
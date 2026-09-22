import React, { useState, useEffect } from "react";
import axios from "../../../axiosConfig";
import SearchableDropdown from "../attendance/SearchableDropdown";
import { X } from "lucide-react";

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
  const [admins, setAdmins] = useState([]);
  const [isCreating, setIsCreating] = useState(false);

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
    setIsCreating(true);
    try {
      const newTask = {
        title,
        description,
        assignedTo: assignedTo.value,
        dueDate,
        priority,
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
    } catch (err) {
      console.error("Failed to create task", err);
      alert(err.response?.data?.message || "Failed to create task");
    } finally {
      setIsCreating(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 sm:p-6 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-200 my-auto">
        {/* HEADER */}
        <div className="flex justify-between items-center px-6 py-4 border-b border-slate-200 bg-slate-50/50">
          <div>
            <h2 className="text-xl font-bold text-slate-800">Create Task</h2>
            <p className="text-xs text-slate-500 mt-0.5">Assign a new task to your team members</p>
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
              {isCreating ? "Creating..." : "Create Task"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateTaskModal;
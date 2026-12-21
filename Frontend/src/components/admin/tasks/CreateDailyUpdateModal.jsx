import React, { useState, useEffect } from "react";
import axios from "../../../axiosConfig";
import { motion } from "framer-motion";
import { X } from "lucide-react";
import InfoModal from "../modals/InfoModal";

const DEFAULT_ASSIGNEE = {
  name: "UDYVEXA Super Admin (Supreme)",
  id: "9f9a6dce-b328-4197-a1d0-c4956ae11eec",
};

const getISTDateKey = (date = new Date()) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);

const CreateDailyUpdateModal = ({
  isOpen,
  onClose,
  onUpdateCreated,
  onUpdateEdited,
  admin,
  existingUpdate,
}) => {
  const [assigners, setAssigners] = useState([DEFAULT_ASSIGNEE]);
  const [formData, setFormData] = useState({
    date: getISTDateKey(),
    assignedBy: DEFAULT_ASSIGNEE.name,
    assignedById: DEFAULT_ASSIGNEE.id,
    taskDetails: "",
    comments: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [infoModalOpen, setInfoModalOpen] = useState(false);
  const [infoModalMessage, setInfoModalMessage] = useState("");
  const [infoModalTitle, setInfoModalTitle] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    // Fetch available assigners (Supreme Admin + employee's assigned Team Lead, if any)
    const fetchAssigners = async () => {
      try {
        const res = await axios.get("/admin/assigners");
        const list = res.data?.data || res.data || [];
        const normalized = Array.isArray(list)
          ? list
              .map((a) => ({
                id: a._id || a.id || DEFAULT_ASSIGNEE.id,
                name: a.label || a.name || DEFAULT_ASSIGNEE.name,
                role: a.role || "",
              }))
              .filter((a) => a.name)
          : [];
        const finalOptions =
          normalized.length > 0 ? normalized : [DEFAULT_ASSIGNEE];
        setAssigners(finalOptions);

        if (!existingUpdate) {
          const supreme = finalOptions.find(
            (a) =>
              a.role === "Supreme" ||
              a.name.toLowerCase().includes("super admin")
          );
          const defaultOpt = supreme || finalOptions[0];
          setFormData((prev) => ({
            ...prev,
            assignedBy: prev.assignedBy || defaultOpt.name,
            assignedById: defaultOpt.id,
          }));
        }
      } catch (err) {
        console.error("Failed to fetch assigners", err);
      }
    };
    fetchAssigners();
  }, [isOpen, existingUpdate]);

  useEffect(() => {
    if (existingUpdate) {
      const parsedDate = existingUpdate.date
        ? getISTDateKey(new Date(existingUpdate.date))
        : getISTDateKey();

      const currentAssignedBy =
        existingUpdate.assignedBy &&
        existingUpdate.assignedBy !== "UDYVEXA Super Admin" &&
        existingUpdate.assignedBy !== "Admin"
          ? existingUpdate.assignedBy
          : DEFAULT_ASSIGNEE.name;

      const currentAssignedById =
        existingUpdate.assignedById || DEFAULT_ASSIGNEE.id;

      setFormData({
        date: parsedDate,
        assignedBy: currentAssignedBy,
        assignedById: currentAssignedById,
        taskDetails: existingUpdate.taskDetails || existingUpdate.summary || "",
        comments: existingUpdate.comments || "",
      });
    } else {
      setFormData({
        date: getISTDateKey(),
        assignedBy: DEFAULT_ASSIGNEE.name,
        assignedById: DEFAULT_ASSIGNEE.id,
        taskDetails: "",
        comments: "",
      });
    }
  }, [existingUpdate, isOpen]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === "assignedBy") {
      const matched = assigners.find((a) => a.name === value);
      setFormData((prev) => ({
        ...prev,
        assignedBy: value,
        assignedById: matched?.id || prev.assignedById || DEFAULT_ASSIGNEE.id,
      }));
      return;
    }
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const payload = {
        ...formData,
        assignedBy: formData.assignedBy || DEFAULT_ASSIGNEE.name,
        assignedById: formData.assignedById || DEFAULT_ASSIGNEE.id,
      };

      if (existingUpdate) {
        const updateId = existingUpdate._id || existingUpdate.id;
        if (!updateId) {
          throw new Error("Missing record identifier for update");
        }
        const res = await axios.put(`/daily-updates/${updateId}`, payload);
        if (onUpdateEdited) {
          onUpdateEdited(res.data);
        }
      } else {
        const res = await axios.post("/daily-updates", payload);
        if (onUpdateCreated) {
          onUpdateCreated(res.data);
        }
      }
      onClose();
    } catch (error) {
      console.error("Failed to submit daily update", error);
      if (error.response && error.response.status === 409) {
        setInfoModalTitle("Update Failed");
        setInfoModalMessage(error.response.data?.message || "Conflict occurred");
        setInfoModalOpen(true);
      } else {
        setInfoModalTitle("Error");
        setInfoModalMessage(
          `Failed to save daily update: ${
            error.response?.data?.message || error.message
          }`
        );
        setInfoModalOpen(true);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  // Resolve staff author name accurately
  const staffName =
    existingUpdate?.adminId?.name ||
    existingUpdate?.author ||
    existingUpdate?.name ||
    admin?.name ||
    "Staff Member";

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex justify-center items-center p-4 overflow-y-auto">
      <InfoModal
        isOpen={infoModalOpen}
        onClose={() => setInfoModalOpen(false)}
        title={infoModalTitle}
        message={infoModalMessage}
      />
      <motion.div
        initial={{ y: -20, opacity: 0, scale: 0.98 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        exit={{ y: 20, opacity: 0, scale: 0.98 }}
        className="bg-white rounded-2xl shadow-2xl p-6 sm:p-8 w-full max-w-lg my-auto max-h-[92vh] flex flex-col"
      >
        <div className="flex justify-between items-center pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-800">
              {existingUpdate ? "Edit Daily Update" : "Create Daily Update"}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              {existingUpdate
                ? "Update staff daily progress, tasks, and comments."
                : "Submit your daily tasks and updates sheet."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-100 transition"
            title="Close"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto pt-4 space-y-4 pr-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5">
                Staff Name
              </label>
              <input
                type="text"
                value={staffName}
                disabled
                readOnly
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-slate-100/80 text-slate-700 font-medium cursor-not-allowed"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5">
                Date
              </label>
              <input
                type="date"
                name="date"
                value={formData.date}
                onChange={handleChange}
                required
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-300 focus:border-indigo-500 outline-none transition bg-white"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="assignedBy"
              className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5"
            >
              Assigned By
            </label>
            <select
              id="assignedBy"
              name="assignedBy"
              value={formData.assignedBy || DEFAULT_ASSIGNEE.name}
              onChange={handleChange}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-slate-50 text-slate-700 font-medium focus:ring-2 focus:ring-indigo-300 focus:border-indigo-500 outline-none transition cursor-pointer"
            >
              {formData.assignedBy &&
                !assigners.some((a) => a.name === formData.assignedBy) && (
                  <option value={formData.assignedBy}>{formData.assignedBy}</option>
                )}
              {assigners.map((opt) => (
                <option key={opt.id || opt.name} value={opt.name}>
                  {opt.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="taskDetails"
              className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5"
            >
              Task Details
            </label>
            <textarea
              id="taskDetails"
              name="taskDetails"
              value={formData.taskDetails}
              onChange={handleChange}
              required
              rows={3}
              placeholder="Enter complete task description..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-300 focus:border-indigo-500 outline-none transition resize-y"
            />
          </div>

          <div>
            <label
              htmlFor="comments"
              className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5"
            >
              Comments
            </label>
            <textarea
              id="comments"
              name="comments"
              value={formData.comments}
              onChange={handleChange}
              rows={3}
              placeholder="Enter comments, blocker details, or notes..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-300 focus:border-indigo-500 outline-none transition resize-y"
            />
          </div>

          <div className="pt-4 border-t border-slate-100 flex justify-end items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg shadow-sm hover:bg-indigo-700 transition disabled:bg-indigo-300 disabled:cursor-not-allowed flex items-center gap-2 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>{existingUpdate ? "Saving..." : "Submitting..."}</span>
                </>
              ) : (
                <span>{existingUpdate ? "Save Changes" : "Submit"}</span>
              )}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};

export default CreateDailyUpdateModal;

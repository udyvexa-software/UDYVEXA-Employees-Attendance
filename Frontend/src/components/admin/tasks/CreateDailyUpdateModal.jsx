import React, { useState, useEffect } from "react";
import axios from "../../../axiosConfig";
import { motion } from "framer-motion";
import { X } from "lucide-react";
import InfoModal from "../modals/InfoModal";

const CreateDailyUpdateModal = ({
  isOpen,
  onClose,
  onUpdateCreated,
  onUpdateEdited,
  admin,
  existingUpdate,
}) => {
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split("T")[0],
    assignedBy: "",
    taskDetails: "",
    comments: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [infoModalOpen, setInfoModalOpen] = useState(false);
  const [infoModalMessage, setInfoModalMessage] = useState("");
  const [infoModalTitle, setInfoModalTitle] = useState("");

  const [assigners, setAssigners] = useState([]);
  const [loadingAssigners, setLoadingAssigners] = useState(false);

  useEffect(() => {
    // Fetch potential assigners based on hierarchy
    const fetchAssigners = async () => {
      setLoadingAssigners(true);
      try {
        const res = await axios.get("/admin/assigners");
        const list = res.data?.data || res.data || [];
        const seen = new Set();
        const uniqueAssigners = [];
        list.forEach((a) => {
          const idKey = String(a._id || a.id || a.name || "").trim();
          if (idKey && !seen.has(idKey)) {
            seen.add(idKey);
            uniqueAssigners.push(a);
          }
        });
        setAssigners(uniqueAssigners);
      } catch (err) {
        console.error("Failed to fetch assigners", err);
      } finally {
        setLoadingAssigners(false);
      }
    };
    fetchAssigners();
  }, []);

  useEffect(() => {
    if (existingUpdate) {
      setFormData({
        date: new Date(existingUpdate.date).toISOString().split("T")[0],
        assignedBy: existingUpdate.assignedBy,
        taskDetails: existingUpdate.taskDetails,
        comments: existingUpdate.comments,
      });
    } else {
      setFormData({
        date: new Date().toISOString().split("T")[0],
        assignedBy: "",
        taskDetails: "",
        comments: "",
      });
    }
  }, [existingUpdate, isOpen]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      if (existingUpdate) {
        const res = await axios.put(
          `/daily-updates/${existingUpdate._id}`,
          formData
        );
        onUpdateEdited(res.data);
      } else {
        const res = await axios.post("/daily-updates", formData);
        onUpdateCreated(res.data);
      }
      onClose();
    } catch (error) {
      console.error("Failed to submit daily update", error);
      if (error.response && error.response.status === 409) {
        setInfoModalTitle("Update Failed");
        setInfoModalMessage(error.response.data.message);
        setInfoModalOpen(true);
      } else {
        setInfoModalTitle("Error");
        setInfoModalMessage(
          `Failed to submit daily update: ${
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

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-center items-center">
      <InfoModal
        isOpen={infoModalOpen}
        onClose={() => setInfoModalOpen(false)}
        title={infoModalTitle}
        message={infoModalMessage}
      />
      <motion.div
        initial={{ y: -50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 50, opacity: 0 }}
        className="bg-white rounded-lg shadow-xl p-8 w-full max-w-lg"
      >
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-slate-800">
            {existingUpdate ? "Edit" : "Create"} Daily Update
          </h2>
          <button onClick={onClose} className="text-slate-500 hover:text-slate-800">
            <X size={24} />
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1">
                Name
              </label>
              <input
                type="text"
                value={admin.name}
                disabled
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-slate-100 cursor-not-allowed"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1">
                Date
              </label>
              <input
                type="date"
                name="date"
                value={formData.date}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-300"
              />
            </div>
          </div>
          <div className="mb-4">
            <label
              htmlFor="assignedBy"
              className="block text-sm font-medium text-slate-600 mb-1"
            >
              Assigned By
            </label>
            {loadingAssigners ? (
               <div className="text-sm text-slate-400">Loading potential assigners...</div>
            ) : (
              <select
                id="assignedBy"
                name="assignedBy"
                value={formData.assignedBy}
                onChange={handleChange}
                required
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-300 bg-white"
              >
                <option value="">Select Assigner</option>
                {assigners.map((a) => (
                  <option key={a._id} value={a.name}>
                    {a.name} ({a.role})
                  </option>
                ))}
              </select>
            )}
          </div>
          <div className="mb-4">
            <label
              htmlFor="taskDetails"
              className="block text-sm font-medium text-slate-600 mb-1"
            >
              Task Details
            </label>
            <input
              type="text"
              id="taskDetails"
              name="taskDetails"
              value={formData.taskDetails}
              onChange={handleChange}
              required
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-300"
            />
          </div>
          <div className="mb-6">
            <label
              htmlFor="comments"
              className="block text-sm font-medium text-slate-600 mb-1"
            >
              Comments
            </label>
            <textarea
              id="comments"
              name="comments"
              value={formData.comments}
              onChange={handleChange}
              required
              rows="4"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-300"
            ></textarea>
          </div>
          <div className="flex justify-end gap-4">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 bg-slate-200 text-slate-800 rounded-lg hover:bg-slate-300 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 bg-indigo-600 text-white rounded-lg shadow-md hover:bg-indigo-700 transition disabled:bg-indigo-300 disabled:cursor-not-allowed"
            >
              {isSubmitting ? "Submitting..." : "Submit"}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};

export default CreateDailyUpdateModal;

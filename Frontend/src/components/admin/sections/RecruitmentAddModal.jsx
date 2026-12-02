import React, { useMemo, useState } from "react";
import axios from "../../../axiosConfig";
import { Dropdown } from "primereact/dropdown";
import { X, User, Briefcase, Award, FileText, Check } from "lucide-react";

const POSITION_OPTIONS = [
  "Telecaller",
  "HR Recruiter",
  "Student Success Manager",
  "Graphic Designer",
  "Sales Team Leader",
  "Digital Marketing Executive",
  "Other",
].map((option) => ({
  label: option === "Other" ? "Other (specify)" : option,
  value: option,
}));

const AVAILABILITY_OPTIONS = ["Immediate", "Within 15 days", "Within 30 days"].map(
  (option) => ({ label: option, value: option }),
);

const EXPERIENCE_OPTIONS = ["Fresher", "0–1 Year", "1–3 Years", "3+ Years"].map(
  (option) => ({ label: option, value: option }),
);

const GENDER_OPTIONS = ["Male", "Female", "Other"].map((option) => ({
  label: option,
  value: option,
}));

const RecruitmentAddModal = ({ isOpen, onClose, onCreated }) => {
  const [formData, setFormData] = useState({
    fullName: "",
    dob: "",
    gender: "",
    mobile: "",
    email: "",
    position: "",
    positionOther: "",
    availability: "",
    experience: "",
  });
  const [resumeFile, setResumeFile] = useState(null);
  const [resumeData, setResumeData] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const positionValue = useMemo(() => {
    if (formData.position === "Other" && formData.positionOther.trim()) {
      return formData.positionOther.trim();
    }
    return formData.position;
  }, [formData.position, formData.positionOther]);

  const handleChange = (field) => (e) => {
    setFormData((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setError("Resume file size must be 5 MB or less.");
      setResumeFile(null);
      setResumeData("");
      return;
    }
    setError("");
    setResumeFile(file);
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result || "";
      const base64 = String(result).split(",")[1] || "";
      setResumeData(base64);
    };
    reader.onerror = () => {
      setError("Failed to read selected resume file.");
    };
    reader.readAsDataURL(file);
  };

  const validate = () => {
    if (!formData.fullName.trim()) return "Full Name is required";
    if (!formData.dob) return "Date of Birth is required";
    if (!formData.gender) return "Gender is required";
    if (!formData.mobile.trim()) return "Mobile Number is required";
    if (!formData.email.trim()) return "Email ID is required";
    if (!positionValue) return "Position is required";
    if (!formData.availability) return "Joining Availability is required";
    if (!formData.experience) return "Total Experience is required";
    if (!resumeData || !resumeFile) return "Resume file is required";
    return "";
  };

  const handleSubmit = async () => {
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      await axios.post("/recruitments", {
        fullName: formData.fullName.trim(),
        dob: formData.dob,
        gender: formData.gender,
        mobile: formData.mobile.trim(),
        email: formData.email.trim(),
        position: positionValue,
        availability: formData.availability,
        experience: formData.experience,
        resumeName: resumeFile?.name || "resume.pdf",
        resumeData: resumeData,
      });
      if (onCreated) onCreated();
      onClose();
      setFormData({
        fullName: "",
        dob: "",
        gender: "",
        mobile: "",
        email: "",
        position: "",
        positionOther: "",
        availability: "",
        experience: "",
      });
      setResumeFile(null);
      setResumeData("");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save recruitment");
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 sm:p-6 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-200 my-auto">
        <div className="flex justify-between items-center px-6 py-4 border-b border-slate-200 bg-slate-50/50 shrink-0">
          <div>
            <h2 className="text-xl font-bold text-slate-800">Add Recruitment Applicant</h2>
            <p className="text-xs text-slate-500 mt-0.5">Fill in personal and professional candidate details</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-600 rounded-lg text-xs font-semibold">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-slate-50/70 p-5 rounded-xl border border-slate-200/80 space-y-4">
              <h3 className="text-xs font-semibold text-[#018ffc] uppercase tracking-wider flex items-center gap-2 border-b border-slate-200/60 pb-2">
                <User className="w-4 h-4 text-[#018ffc]" /> Personal Details
              </h3>
              <div className="space-y-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Full Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Ananya Sharma"
                    value={formData.fullName}
                    onChange={handleChange("fullName")}
                    className="w-full h-10 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all placeholder:text-slate-400"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                      Date of Birth <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="date"
                      value={formData.dob}
                      onChange={handleChange("dob")}
                      className="w-full h-10 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                      Gender <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={formData.gender}
                      onChange={(e) => setFormData((prev) => ({ ...prev, gender: e.target.value }))}
                      className="w-full h-10 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all"
                    >
                      <option key="default" value="">Select</option>
                      {GENDER_OPTIONS.map((g) => (
                        <option key={g.value} value={g.value}>{g.label}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Mobile Number <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="tel"
                    placeholder="e.g. +91 9876543210"
                    value={formData.mobile}
                    onChange={handleChange("mobile")}
                    className="w-full h-10 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all placeholder:text-slate-400"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Email ID <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="email"
                    placeholder="e.g. ananya@gmail.com"
                    value={formData.email}
                    onChange={handleChange("email")}
                    className="w-full h-10 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all placeholder:text-slate-400"
                  />
                </div>
              </div>
            </div>

            <div className="bg-slate-50/70 p-5 rounded-xl border border-slate-200/80 space-y-4">
              <h3 className="text-xs font-semibold text-purple-700 uppercase tracking-wider flex items-center gap-2 border-b border-slate-200/60 pb-2">
                <Briefcase className="w-4 h-4 text-purple-500" /> Position & Documents
              </h3>
              <div className="space-y-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Applying for Position <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.position}
                    onChange={(e) => setFormData((prev) => ({ ...prev, position: e.target.value }))}
                    className="w-full h-10 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all"
                  >
                    <option key="default" value="">Select position</option>
                    {POSITION_OPTIONS.map((p) => (
                      <option key={p.value} value={p.value}>{p.label}</option>
                    ))}
                  </select>
                  {formData.position === "Other" && (
                    <input
                      type="text"
                      placeholder="Specify position"
                      value={formData.positionOther}
                      onChange={handleChange("positionOther")}
                      className="w-full h-10 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg mt-2 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none"
                    />
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                      Joining Availability <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={formData.availability}
                      onChange={(e) => setFormData((prev) => ({ ...prev, availability: e.target.value }))}
                      className="w-full h-10 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all"
                    >
                      <option key="default" value="">Select availability</option>
                      {AVAILABILITY_OPTIONS.map((a) => (
                        <option key={a.value} value={a.value}>{a.label}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                      Total Experience <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={formData.experience}
                      onChange={(e) => setFormData((prev) => ({ ...prev, experience: e.target.value }))}
                      className="w-full h-10 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all"
                    >
                      <option key="default" value="">Select experience</option>
                      {EXPERIENCE_OPTIONS.map((exp) => (
                        <option key={exp.value} value={exp.value}>{exp.label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Upload Resume (PDF/DOC) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx"
                    onChange={handleFileChange}
                    className="w-full text-xs text-slate-500 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-[#018ffc] hover:file:bg-blue-100 border border-slate-300 rounded-lg bg-white cursor-pointer"
                  />
                  {resumeFile && (
                    <p className="text-xs text-[#018ffc] font-medium mt-1">
                      Selected: {resumeFile.name}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 px-6 py-4 border-t border-slate-200 bg-slate-50/50 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-semibold hover:bg-slate-50 transition-colors shadow-xs"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitting}
            className="px-5 py-2 bg-gradient-to-r from-[#018ffc] to-[#0066cc] text-white rounded-xl text-sm font-semibold hover:shadow-lg hover:shadow-blue-500/25 transition-all shadow-xs disabled:opacity-50 flex items-center gap-1.5"
          >
            <Check className="w-4 h-4" /> {submitting ? "Saving..." : "Save Recruitment"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default RecruitmentAddModal;

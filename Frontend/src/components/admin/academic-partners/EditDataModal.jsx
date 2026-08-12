import React, { useMemo, useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Save, X, Plus, Trash2, AlertCircle } from "lucide-react";

const STAGE_DEFS = [
  {
    id: "basic",
    label: "Basic Info",
    keys: [
      "title",
      "instituteName",
      "location",
      "type",
      "rating",
      "reviewsCount",
      "nirfRank",
      "successRate",
      "toppers",
      "establishmentYear",
      "plan",
      "membership",
    ],
  },
  {
    id: "fees",
    label: "Fees & Packages",
    keys: ["total_fee", "avg_package", "highest_package", "certificate_grade"],
  },
  {
    id: "media",
    label: "Media & Images",
    keys: ["mainImageUrl", "logoImageUrl", "shorts", "videoReviews", "videos", "shortVideos"],
  },
  {
    id: "benefits",
    label: "Benefits",
    keys: ["aspire_benefits", "aspirenext_benefits", "institute_benefits"],
  },
  {
    id: "academics",
    label: "Academics",
    keys: [
      "fields",
      "courses",
      "coursesAndFees",
      "modesOfLearning",
      "facultyList",
      "faculty",
      "admissionDetails",
      "overview",
      "overviewDescription",
    ],
  },
  {
    id: "campus",
    label: "Campus & Hostel",
    keys: ["hostelDetails", "placements", "scholarships", "enrolled_success_stories"],
  },
  {
    id: "reviews",
    label: "Reviews & Description",
    keys: ["reviews", "description"],
  },
];

const FormField = ({ fieldKey, value, onChange, error }) => {
  const [isImage, setIsImage] = useState(false);

  useEffect(() => {
    if (
      typeof value === "string" &&
      value.startsWith("http") &&
      (value.endsWith(".jpg") || value.endsWith(".png") || value.endsWith(".gif"))
    ) {
      setIsImage(true);
    } else {
      setIsImage(false);
    }
  }, [value]);

  const handleInputChange = (e) => {
    const { value: val, type, checked } = e.target;
    onChange(fieldKey, type === "checkbox" ? checked : val);
  };

  const renderField = () => {
    if (fieldKey === "_id" || fieldKey === "__v") {
      if (fieldKey === "__v") return null;
      return (
        <input
          type="text"
          value={value || ""}
          readOnly
          className="w-full border rounded-md px-3 py-2 bg-gray-100 cursor-not-allowed focus:outline-none"
        />
      );
    }

    if (fieldKey === "type") {
      return (
        <select
          value={value || "Private"}
          onChange={handleInputChange}
          className="w-full h-10 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all"
        >
          <option value="Private">Private</option>
          <option value="Public">Public</option>
          <option value="Government">Government</option>
          <option value="Deemed">Deemed</option>
          <option value="Autonomous">Autonomous</option>
        </select>
      );
    }

    if (fieldKey === "plan") {
      return (
        <select
          value={value || "Elite"}
          onChange={handleInputChange}
          className="w-full h-10 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all"
        >
          <option value="Elite">Elite</option>
          <option value="Premium">Premium</option>
          <option value="Pro">Pro</option>
        </select>
      );
    }

    if (isImage) {
      return (
        <div className="flex items-center gap-4">
          <img src={value} alt={fieldKey} className="w-12 h-12 object-cover rounded-lg mr-2 border border-slate-200" />
          <input
            type="text"
            value={value || ""}
            onChange={handleInputChange}
            className="w-full h-10 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all"
          />
        </div>
      );
    }

    if (typeof value === "string") {
      return (
        <input
          type="text"
          value={value}
          onChange={handleInputChange}
          className={`w-full h-10 px-3 py-2 text-sm bg-white border rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all ${
            error ? "border-red-500 bg-red-50" : "border-slate-300"
          }`}
        />
      );
    } else if (typeof value === "number") {
      return (
        <input
          type="number"
          value={value}
          onChange={handleInputChange}
          className="w-full h-10 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all"
        />
      );
    } else if (typeof value === "boolean") {
      return (
        <input
          type="checkbox"
          checked={value}
          onChange={handleInputChange}
          className="h-6 w-6 rounded-md border-gray-300 text-indigo-600 focus:ring-indigo-500"
        />
      );
    } else if (Array.isArray(value)) {
      return (
        <div className="pl-4 border-l-2 border-gray-200 space-y-2">
          {value.map((item, index) => (
            <div key={index} className="flex items-center gap-2 mb-2">
              <div className="flex-grow">
                <FormField
                  fieldKey={index}
                  value={item}
                  onChange={(k, v) => {
                    const newArray = [...value];
                    newArray[k] = v;
                    onChange(fieldKey, newArray);
                  }}
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  const newArray = [...value];
                  newArray.splice(index, 1);
                  onChange(fieldKey, newArray);
                }}
                className="p-2 text-red-500 hover:bg-red-100 rounded-full"
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => onChange(fieldKey, [...value, "New Item"])}
            className="mt-2 text-sm text-indigo-600 hover:underline"
          >
            <Plus size={14} className="inline-block mr-1" /> Add Item
          </button>
        </div>
      );
    } else if (typeof value === "object" && value !== null) {
      return (
        <div className="pl-4 border-l-2 border-gray-200 space-y-2">
          {Object.entries(value).map(([k, v]) => (
            <div key={k} className="mb-2">
              <label className="text-sm font-medium text-gray-700 capitalize">
                {k.replace(/([A-Z])/g, " $1")}
              </label>
              <FormField
                fieldKey={k}
                value={v}
                onChange={(nestedKey, nestedValue) => {
                  onChange(fieldKey, { ...value, [nestedKey]: nestedValue });
                }}
              />
            </div>
          ))}
          <button
            type="button"
            onClick={() => {
              const newKey = prompt("Enter new field name");
              if (newKey) {
                onChange(fieldKey, { ...value, [newKey]: "New Value" });
              }
            }}
            className="mt-2 text-sm text-indigo-600 hover:underline"
          >
            <Plus size={14} className="inline-block mr-1" /> Add Field
          </button>
        </div>
      );
    }

    return <span className="text-gray-500">Unsupported data type</span>;
  };

  return (
    <div className="w-full">
      {renderField()}
      {error && (
        <p className="text-xs text-red-600 font-medium mt-1 flex items-center gap-1">
          <AlertCircle size={12} /> {error}
        </p>
      )}
    </div>
  );
};

export default function EditDataModal({
  isOpen,
  onClose,
  data,
  onSave,
  title,
}) {
  const [editedData, setEditedData] = useState(null);
  const [activeStage, setActiveStage] = useState("basic");
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setEditedData(data ? JSON.parse(JSON.stringify(data)) : null);
    setErrors({});
    setIsSubmitting(false);
  }, [data, isOpen]);

  const stages = useMemo(() => {
    if (!editedData) return [];
    const keys = Object.keys(editedData).filter(
      (key) => key !== "_id" && key !== "__v"
    );
    const used = new Set();
    const defined = STAGE_DEFS.map((stage) => {
      const stageKeys = stage.keys.filter((k) => keys.includes(k));
      stageKeys.forEach((k) => used.add(k));
      return { ...stage, keys: stageKeys };
    }).filter((stage) => stage.keys.length > 0);

    const otherKeys = keys.filter((k) => !used.has(k));
    if (otherKeys.length > 0) {
      defined.push({
        id: "other",
        label: "Other Fields",
        keys: otherKeys,
      });
    }
    return defined;
  }, [editedData]);

  useEffect(() => {
    if (stages.length > 0 && !stages.some((s) => s.id === activeStage)) {
      setActiveStage(stages[0].id);
    }
  }, [stages, activeStage]);

  const validate = () => {
    const newErrors = {};
    if (!editedData) return false;

    const nameVal = editedData.title || editedData.instituteName;
    if (!nameVal || !nameVal.trim()) {
      if ("title" in editedData) newErrors.title = "Name/Title is required.";
      if ("instituteName" in editedData) newErrors.instituteName = "Institute Name is required.";
    }

    if ("location" in editedData && (!editedData.location || !editedData.location.trim())) {
      newErrors.location = "Location is required.";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) {
      setActiveStage("basic");
      return;
    }
    setIsSubmitting(true);
    try {
      await onSave(editedData);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChange = (key, value) => {
    setEditedData((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: null }));
    }
  };

  if (!isOpen || !editedData) {
    return null;
  }

  const activeStageDef = stages.find((stage) => stage.id === activeStage);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 sm:p-6 overflow-y-auto"
        >
          <motion.div
            initial={{ scale: 0.98, y: 8 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.98, y: 8 }}
            className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-5xl max-h-[90vh] overflow-auto border border-slate-200 animate-in fade-in zoom-in-95 duration-200 my-auto"
          >
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="text-xl font-semibold text-slate-800">
                  {title}
                </h3>
                <p className="text-sm text-slate-500">
                  Fill details step-by-step. Use the stages on the left to navigate.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="p-2 rounded-full hover:bg-gray-200"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-6">
              <div className="border rounded-xl p-3 bg-slate-50" role="tablist" aria-label="Form stages">
                {stages.map((stage) => (
                  <button
                    key={stage.id}
                    type="button"
                    role="tab"
                    aria-selected={activeStage === stage.id}
                    onClick={() => setActiveStage(stage.id)}
                    className={`w-full text-left px-3 py-2 rounded-lg text-sm font-semibold mb-2 transition ${
                      activeStage === stage.id
                        ? "bg-indigo-600 text-white"
                        : "text-slate-700 hover:bg-white"
                    }`}
                  >
                    {stage.label}
                    <span className="ml-2 text-xs font-normal opacity-80">
                      ({stage.keys.length})
                    </span>
                  </button>
                ))}
              </div>

              <div role="tabpanel" aria-label={activeStageDef?.label}>
                {activeStageDef ? (
                  <div className="space-y-4">
                    <h4 className="text-sm font-semibold text-slate-700">
                      {activeStageDef.label}
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {activeStageDef.keys.map((key) => (
                        <div key={key} className="md:col-span-1">
                          <label className="text-sm font-semibold text-gray-700 capitalize">
                            {key.replace(/([A-Z])/g, " $1")}
                          </label>
                          <FormField
                            fieldKey={key}
                            value={editedData[key]}
                            onChange={handleChange}
                            error={errors[key]}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-slate-500">No fields available.</p>
                )}
              </div>
            </div>

            <div className="mt-6">
              <button
                type="button"
                onClick={() => {
                  const newKey = prompt("Enter new field name");
                  if (newKey) {
                    handleChange(newKey, "New Value");
                  }
                }}
                className="text-sm text-indigo-600 hover:underline"
              >
                <Plus size={14} className="inline-block mr-1" /> Add New Field
              </button>
            </div>

            <div className="mt-4 flex justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="px-4 py-2 bg-white border rounded hover:bg-slate-50 font-medium text-sm transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={isSubmitting}
                className="px-4 py-2 bg-indigo-600 text-white rounded font-medium text-sm hover:bg-indigo-700 disabled:opacity-50 transition flex items-center gap-2"
              >
                <Save size={16} />
                {isSubmitting ? "Saving..." : "Save & Close"}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

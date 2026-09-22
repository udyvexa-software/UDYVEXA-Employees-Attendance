import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, X } from "lucide-react";

const EditExamModal = ({
  editModalOpen,
  editingTestDoc,
  setEditModalOpen,
  setEditingTestDoc,
  saveQuestions,
  savingQuestions,
  questions,
  setQuestions,
  setEditingTestDocDetails,
}) => {
  const inputClass =
    "w-full border rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-200";

  const APPLICABLE_TO_LIST = [
    "MPC / PCM",
    "BiPC / PCB",
    "PCMB",
    "MEC",
    "CEC",
    "HEBA",
    "CEBA",
    "MESEBA",
    "HEG",
    "HES",
    "VOCATIONAL",
    "Other",
    "degree",
  ];

  const handleApplicableToChange = (e) => {
    const selectedOption = e.target.value;
    if (
      selectedOption &&
      !editingTestDoc.applicableTo.includes(selectedOption)
    ) {
      setEditingTestDocDetails("applicableTo", [
        ...(editingTestDoc.applicableTo || []),
        selectedOption,
      ]);
    }
  };

  const removeApplicableTo = (optionToRemove) => {
    setEditingTestDocDetails(
      "applicableTo",
      editingTestDoc.applicableTo.filter((option) => option !== optionToRemove)
    );
  };

  return (
    <AnimatePresence>
      {editModalOpen && editingTestDoc && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
        >
          <motion.div
            initial={{ scale: 0.98, y: 8 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.98, y: 8 }}
            className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-4xl max-h-[90vh] overflow-auto"
          >
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="text-xl font-semibold text-slate-800">
                  Edit Exam — {editingTestDoc.testId}
                </h3>
                <div className="text-sm text-slate-500">
                  Update metadata and questions. Save to persist changes.
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    setEditModalOpen(false);
                    setEditingTestDoc(null);
                    setQuestions([]);
                  }}
                  className="px-3 py-2 bg-white border rounded"
                >
                  Close
                </button>
                <button
                  onClick={saveQuestions}
                  disabled={savingQuestions}
                  className="px-3 py-2 bg-indigo-600 text-white rounded"
                >
                  {savingQuestions ? (
                    "Saving..."
                  ) : (
                    <>
                      <Check className="inline mr-2" /> Save
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="text-xs text-slate-500">Test ID</label>
                <input
                  value={editingTestDoc.testId}
                  readOnly
                  className={`${inputClass} bg-slate-50 cursor-not-allowed`}
                />
              </div>
              <div>
                <label className="text-xs text-slate-500">Title</label>
                <input
                  value={editingTestDoc.title || ""}
                  onChange={(e) =>
                    setEditingTestDocDetails("title", e.target.value)
                  }
                  className={inputClass}
                />
              </div>
              <div className="md:col-span-2">
                <label className="text-xs text-slate-500">Description</label>
                <textarea
                  value={editingTestDoc.description || ""}
                  onChange={(e) =>
                    setEditingTestDocDetails("description", e.target.value)
                  }
                  className={`${inputClass} h-24`}
                />
              </div>
              <div className="md:col-span-2">
                <label className="text-xs text-slate-500">Applicable To</label>
                <div className="flex flex-wrap gap-2 mb-2">
                  {(editingTestDoc.applicableTo || []).map((option, idx) => (
                    <div
                      key={`${option}-${idx}`}
                      className="bg-indigo-100 text-indigo-700 text-sm font-medium px-2.5 py-0.5 rounded-full flex items-center"
                    >
                      {option}
                      <button
                        onClick={() => removeApplicableTo(option)}
                        className="ml-2 text-indigo-500 hover:text-indigo-700"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                </div>
                <select
                  onChange={handleApplicableToChange}
                  className={inputClass}
                  value=""
                >
                  <option value="" disabled>
                    Select an option
                  </option>
                  {APPLICABLE_TO_LIST.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs text-slate-500">Question Count</label>
                <input
                  type="number"
                  min={1}
                  value={editingTestDoc.questionCount || 30}
                  onChange={(e) =>
                    setEditingTestDocDetails(
                      "questionCount",
                      Number(e.target.value)
                    )
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className="text-xs text-slate-500">
                  Duration (minutes)
                </label>
                <input
                  type="number"
                  min={1}
                  value={editingTestDoc.durationMinutes || 60}
                  onChange={(e) =>
                    setEditingTestDocDetails(
                      "durationMinutes",
                      Number(e.target.value)
                    )
                  }
                  className={inputClass}
                />
              </div>
            </div>

            <div className="mb-3 text-slate-600">
              Questions — edit text, options and mark the correct option. Empty
              questions will be ignored on save.
            </div>

            <div className="space-y-3">
              {Array.from({
                length: Math.max(
                  questions.length,
                  editingTestDoc.questionCount || 30
                ),
              }).map((_, idx) => {
                const q = questions[idx] || {
                  text: "",
                  options: ["", "", "", ""],
                  correctAnswer: "",
                };
                return (
                  <div key={idx} className="p-3 border rounded-md bg-slate-50">
                    <div className="flex items-start gap-4">
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <div className="text-sm font-medium mb-1">
                            Q{idx + 1}
                          </div>
                          <div className="text-xs text-slate-400">
                            #{idx + 1}
                          </div>
                        </div>
                        <input
                          value={q.text}
                          onChange={(e) => {
                            const arr = [...questions];
                            arr[idx] = {
                              ...q,
                              text: e.target.value,
                              options: q.options || ["", "", "", ""],
                              correctAnswer: q.correctAnswer || "",
                            };
                            setQuestions(arr);
                          }}
                          placeholder="Question text"
                          className="w-full border rounded px-3 py-2 mb-2"
                        />

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          {(q.options || ["", "", "", ""]).map((opt, oi) => (
                            <div key={oi} className="flex gap-2 items-center">
                              <input
                                value={opt}
                                onChange={(e) => {
                                  const arr = [...questions];
                                  const item = arr[idx] || {
                                    ...q,
                                    options: ["", "", "", ""],
                                  };
                                  item.options = item.options || [
                                    "",
                                    "",
                                    "",
                                    "",
                                  ];
                                  item.options[oi] = e.target.value;
                                  arr[idx] = item;
                                  setQuestions(arr);
                                }}
                                className="flex-1 border rounded px-2 py-1"
                                placeholder={`Option ${oi + 1}`}
                              />
                              <label className="text-xs text-slate-500 flex items-center gap-2">
                                <input
                                  type="radio"
                                  checked={q.correctAnswer === opt}
                                  onChange={() => {
                                    const arr = [...questions];
                                    const item = arr[idx] || {
                                      ...q,
                                      options: ["", "", "", ""],
                                    };
                                    item.correctAnswer = opt;
                                    arr[idx] = item;
                                    setQuestions(arr);
                                  }}
                                />
                                <span className="ml-1">Correct</span>
                              </label>
                            </div>
                          ))}
                        </div>
                        <div className="mt-2 flex gap-2">
                          <button
                            onClick={() => {
                              const arr = [...questions];
                              const item = arr[idx] || { ...q };
                              item.options = [
                                ...(item.options || ["", "", "", ""]),
                                "",
                              ];
                              arr[idx] = item;
                              setQuestions(arr);
                            }}
                            className="text-xs px-2 py-1 border rounded"
                          >
                            + Option
                          </button>

                          <button
                            onClick={() => {
                              const arr = [...questions];
                              arr.splice(idx, 1);
                              setQuestions(arr);
                            }}
                            className="text-xs px-2 py-1 border rounded text-red-600"
                          >
                            Delete Q
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-4 text-right">
              <button
                onClick={() => {
                  setEditModalOpen(false);
                  setEditingTestDoc(null);
                  setQuestions([]);
                }}
                className="px-4 py-2 bg-white border rounded mr-2"
              >
                Cancel
              </button>
              <button
                onClick={saveQuestions}
                disabled={savingQuestions}
                className="px-4 py-2 bg-indigo-600 text-white rounded"
              >
                {savingQuestions ? "Saving..." : "Save & Close"}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default EditExamModal;

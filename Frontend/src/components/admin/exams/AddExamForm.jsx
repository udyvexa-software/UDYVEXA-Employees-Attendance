import React from "react";
import { motion } from "framer-motion";
import { FilePlus, X } from "lucide-react";

const AddExamForm = ({ newExam, setNewExam, createExam, creating }) => {
  const inputClass =
    "w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all bg-white text-slate-800";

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
    if (selectedOption && !newExam.applicableTo.includes(selectedOption)) {
      setNewExam((p) => ({
        ...p,
        applicableTo: [...p.applicableTo, selectedOption],
      }));
    }
  };

  const removeApplicableTo = (optionToRemove) => {
    setNewExam((p) => ({
      ...p,
      applicableTo: p.applicableTo.filter(
        (option) => option !== optionToRemove
      ),
    }));
  };

  return (
    <motion.section
      key="add"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 6 }}
      className="w-full max-w-full"
    >
      <div className="bg-white rounded-2xl p-4 sm:p-6 shadow-sm border max-w-3xl mx-auto w-full">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-xs text-slate-500">
              Test ID (e.g. chem-1)
            </label>
            <input
              placeholder="chem-1"
              value={newExam.testId}
              onChange={(e) =>
                setNewExam((p) => ({ ...p, testId: e.target.value }))
              }
              className={inputClass}
            />
          </div>
          <div>
            <label className="text-xs text-slate-500">Title</label>
            <input
              placeholder="Chemistry"
              value={newExam.title}
              onChange={(e) =>
                setNewExam((p) => ({ ...p, title: e.target.value }))
              }
              className={inputClass}
            />
          </div>
          <div className="md:col-span-2">
            <label className="text-xs text-slate-500">Short description</label>
            <textarea
              placeholder="Short description"
              value={newExam.description}
              onChange={(e) =>
                setNewExam((p) => ({
                  ...p,
                  description: e.target.value,
                }))
              }
              className={`${inputClass} h-28`}
            />
          </div>
          <div className="md:col-span-2">
            <label className="text-xs text-slate-500">Applicable To</label>
            <div className="flex flex-wrap gap-2 mb-2">
              {newExam.applicableTo?.map((option, idx) => (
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
              value={newExam.questionCount}
              onChange={(e) =>
                setNewExam((p) => ({
                  ...p,
                  questionCount: Number(e.target.value),
                }))
              }
              className={inputClass}
            />
          </div>
          <div>
            <label className="text-xs text-slate-500">Duration (minutes)</label>
            <input
              type="number"
              min={1}
              value={newExam.durationMinutes}
              onChange={(e) =>
                setNewExam((p) => ({
                  ...p,
                  durationMinutes: Number(e.target.value),
                }))
              }
              className={inputClass}
            />
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            onClick={() =>
              setNewExam({
                testId: "",
                title: "",
                description: "",
                applicableTo: [],
                questionCount: 30,
                durationMinutes: 60,
              })
            }
            className="px-4 py-2 bg-white border rounded"
          >
            Reset
          </button>
          <button
            onClick={createExam}
            className="px-4 py-2 bg-indigo-600 text-white rounded"
          >
            {creating ? (
              "Creating..."
            ) : (
              <>
                <FilePlus className="inline mr-2" /> Create Exam
              </>
            )}
          </button>
        </div>
      </div>
    </motion.section>
  );
};

export default AddExamForm;

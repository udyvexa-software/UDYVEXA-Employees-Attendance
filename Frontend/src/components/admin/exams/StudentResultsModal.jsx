import React, { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, User, Percent, CheckCircle, BookOpen } from "lucide-react";

const StudentResultsModal = ({ student, onClose }) => {
  const [activeTestId, setActiveTestId] = useState(student?.results[0]?._id || null);

  const activeResult = useMemo(() => {
    return student?.results.find(r => r._id === activeTestId);
  }, [student, activeTestId]);

  if (!student) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, y: 20 }}
          animate={{ scale: 1, y: 0 }}
          exit={{ scale: 0.95, y: 20 }}
          className="bg-slate-50 rounded-2xl shadow-2xl w-full max-w-4xl h-[90vh] flex flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="p-6 border-b border-slate-200 flex items-start justify-between">
            <div>
              <h2 className="text-2xl font-bold text-slate-800">{student.studentName}</h2>
              <p className="text-sm text-slate-500">{student.studentEmail}</p>
              <div className="flex items-center gap-6 mt-4">
                <div className="flex items-center gap-2 text-blue-600">
                  <BookOpen className="w-5 h-5" />
                  <span className="font-semibold">{student.results.length} Exams Taken</span>
                </div>
                <div className="flex items-center gap-2 text-green-600">
                  <CheckCircle className="w-5 h-5" />
                  <span className="font-semibold">Avg. {student.averageScore}%</span>
                </div>
              </div>
            </div>
            <button onClick={onClose} className="p-2 rounded-full hover:bg-slate-200 transition-colors">
              <X className="w-6 h-6 text-slate-600" />
            </button>
          </div>

          {/* Body */}
          <div className="flex-1 flex overflow-hidden">
            {/* Tabs */}
            <nav className="w-1/4 border-r border-slate-200 bg-white overflow-y-auto">
              <ul className="p-3 space-y-1">
                {student.results.map(result => (
                  <li key={result._id}>
                    <button
                      onClick={() => setActiveTestId(result._id)}
                      className={`w-full text-left px-4 py-3 rounded-lg text-sm transition-colors ${
                        activeTestId === result._id
                          ? "bg-indigo-100 text-indigo-700 font-semibold"
                          : "text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      {result.testTitle || result.testId}
                    </button>
                  </li>
                ))}
              </ul>
            </nav>

            {/* Content */}
            <div className="w-3/4 overflow-y-auto p-6">
              <AnimatePresence mode="wait">
                {activeResult && (
                  <motion.div
                    key={activeTestId}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                  >
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                      <InfoCard label="Score" value={`${activeResult.score} / ${activeResult.totalQuestions}`} />
                      <InfoCard label="Percentage" value={`${Math.round((activeResult.score / activeResult.totalQuestions) * 100)}%`} />
                      <InfoCard label="Submitted" value={new Date(activeResult.submittedAt).toLocaleString()} />
                    </div>
                    <div>
                      <h4 className="text-lg font-semibold text-slate-700 mb-3">Answers</h4>
                      <div className="space-y-3">
                        {activeResult.answers?.length > 0 ? (
                          activeResult.answers.map((a, i) => (
                            <div key={i} className="p-4 rounded-lg border bg-white">
                              <p className="font-medium text-slate-800">{i + 1}. {a.questionText}</p>
                              <p className={`mt-2 text-sm ${a.isCorrect ? 'text-green-700' : 'text-red-700'}`}>
                                Selected: <span className="font-semibold">{a.selectedAnswer}</span>
                              </p>
                              {!a.isCorrect && (
                                <p className="text-sm text-slate-500">
                                  Correct Answer: <span className="font-semibold">{a.correctAnswer}</span>
                                </p>
                              )}
                            </div>
                          ))
                        ) : (
                          <p className="text-slate-500 text-center py-4">No detailed answers available.</p>
                        )}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

const InfoCard = ({ label, value }) => (
  <div className="bg-white rounded-lg border p-4">
    <p className="text-xs text-slate-500">{label}</p>
    <p className="text-lg font-bold text-slate-800">{value}</p>
  </div>
);

export default StudentResultsModal;
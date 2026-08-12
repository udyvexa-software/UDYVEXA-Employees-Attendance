import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, CheckCircle, XCircle, FileText, Clock, Award } from "lucide-react";

const SummaryStat = ({ icon: Icon, label, value }) => (
  <div className="flex items-center gap-3 p-3 bg-white rounded-xl shadow-sm border">
    <div className="w-9 h-9 flex items-center justify-center bg-indigo-50 rounded-lg">
      <Icon className="w-5 h-5 text-indigo-600" />
    </div>
    <div>
      <p className="text-xs text-gray-500">{label}</p>
      <p className="font-semibold text-gray-800">{value}</p>
    </div>
  </div>
);

const AnswerCard = ({ answer, index }) => {
  const [open, setOpen] = useState(false);

  const correct = answer.isCorrect;
  return (
    <div className={`rounded-xl border shadow-sm bg-white overflow-hidden`}>
      {/* Header */}
      <button
        onClick={() => setOpen(!open)}
        className="flex w-full items-start justify-between p-4 text-left gap-3"
      >
        <div className="flex-1">
          <span className="text-gray-500 text-xs mr-1">{index + 1}.</span>
          <span className="font-medium text-gray-800">
            {answer.questionText}
          </span>
        </div>
        {correct ?
          <CheckCircle className="w-5 h-5 text-green-500" />
        : <XCircle className="w-5 h-5 text-red-500" />}
      </button>

      {/* Body */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="border-t p-4 space-y-1 text-sm bg-gray-50"
          >
            <p>
              <span className="text-gray-500">Selected:123</span>{" "}
              <span
                className={
                  correct ?
                    "text-gray-700 font-semibold"
                  : "text-red-600 font-semibold"
                }
              >
                {answer.selectedAnswer}
              </span>
            </p>
            <p>
              <span className="text-gray-500">Correct:</span>{" "}
              <span className="text-green-600 font-semibold">
                {answer.correctAnswer}
              </span>
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const ResultDetailModal = ({ detailResult, setDetailResult }) => {
  if (!detailResult) return null;

  const percentage = Math.round(
    (detailResult.score / (detailResult.totalQuestions || 1)) * 100,
  );

  const passed = percentage >= 50;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-2"
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          transition={{ type: "spring", stiffness: 280, damping: 30 }}
          className="bg-gray-100 rounded-2xl shadow-2xl w-full max-w-5xl h-[92vh] flex flex-col"
        >
          {/* Header */}
          <header className="flex items-center justify-between p-4 border-b bg-white rounded-t-2xl">
            <div>
              <h3 className="text-lg font-bold text-gray-900">
                {detailResult.userName ||
                  detailResult.user?.userName ||
                  "Student"}
              </h3>
              <p className="text-sm text-gray-500">
                {detailResult.testTitle || detailResult.testId}
              </p>
            </div>
            <button
              onClick={() => setDetailResult(null)}
              className="p-2 hover:bg-gray-200 rounded-full"
            >
              <X size={22} />
            </button>
          </header>

          {/* Main Layout */}
          <div className="flex-1 flex gap-5 p-5 overflow-hidden">
            {/* Summary */}
            <aside className="w-full lg:w-1/3 flex-shrink-0 flex flex-col gap-4">
              <div
                className={`p-4 rounded-xl text-center font-bold text-xl shadow-md border ${passed ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}
              >
                {percentage}% Score
              </div>

              <SummaryStat
                icon={Award}
                label="Score"
                value={`${detailResult.score} / ${detailResult.totalQuestions}`}
              />
              <SummaryStat
                icon={FileText}
                label="Percentage"
                value={`${percentage}%`}
              />
              <SummaryStat
                icon={Clock}
                label="Submitted"
                value={
                  detailResult.submittedAt ?
                    new Date(detailResult.submittedAt).toLocaleString("en-IN")
                  : "—"
                }
              />

              <div className="hidden lg:block text-xs text-gray-500 mt-2">
                Scroll right side to view answers →
              </div>
            </aside>

            {/* Answers */}
            <main className="flex-1 overflow-y-auto pr-1 space-y-4">
              <h2 className="text-lg font-semibold text-gray-700 mb-2">
                Answers
              </h2>

              {detailResult.answers?.length ?
                detailResult.answers.map((ans, i) => (
                  <AnswerCard key={i} answer={ans} index={i} />
                ))
              : <div className="flex items-center justify-center h-full text-gray-500">
                  No answers available.
                </div>
              }
            </main>
          </div>

          {/* Footer */}
          <footer className="p-4 border-t bg-white rounded-b-2xl text-right">
            <button
              onClick={() => setDetailResult(null)}
              className="px-5 py-2.5 rounded-lg bg-indigo-600 text-white font-semibold hover:bg-indigo-700 shadow"
            >
              Close
            </button>
          </footer>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default ResultDetailModal;

import React from "react";
import { motion } from "framer-motion";
import { Edit3, Trash2, Clock, HelpCircle } from "lucide-react";

const cardGradients = [
  "from-blue-500 to-indigo-600",
  "from-purple-500 to-violet-600",
  "from-green-500 to-teal-600",
  "from-pink-500 to-rose-600",
];

const ExamsGrid = ({ tests, setEditingTestDoc, fetchQuestions, confirmDeleteExam }) => {
  return (
    <motion.section
      key="edit"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 6 }}
    >
      <div className="mb-4 text-slate-600">
        Click the pencil icon to open the editor and modify an exam's questions and details.
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 w-full">
        {tests.map((t, index) => (
          <motion.div
            key={t._id || t.testId}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
            whileHover={{ y: -5, boxShadow: "0px 10px 20px rgba(0,0,0,0.1)" }}
            className={`p-5 sm:p-6 bg-gradient-to-br ${cardGradients[index % cardGradients.length]} text-white rounded-2xl shadow-lg flex flex-col justify-between h-full`}
          >
            <div>
              <div className="text-xs sm:text-sm font-medium opacity-80">{t.testId}</div>
              <div className="text-xl sm:text-2xl font-bold mt-1 break-words">
                {t.title}
              </div>
              <div className="text-xs sm:text-sm opacity-90 mt-2 min-h-[3rem] line-clamp-3 leading-relaxed">
                {t.description || "No description provided."}
              </div>
            </div>

            <div className="mt-6 flex items-center justify-between">
              <div className="flex items-center gap-4 text-sm">
                <div className="flex items-center gap-1.5" title="Number of Questions">
                  <HelpCircle className="w-4 h-4 opacity-80" />
                  <span className="font-medium">{t.questionCount} Qs</span>
                </div>
                <div className="flex items-center gap-1.5" title="Duration">
                  <Clock className="w-4 h-4 opacity-80" />
                  <span className="font-medium">{t.durationMinutes} mins</span>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={async () => {
                    setEditingTestDoc(t);
                    await fetchQuestions(t.testId);
                  }}
                  className="p-2 rounded-full bg-white/20 hover:bg-white/30 transition-colors"
                  title="Edit exam"
                >
                  <Edit3 className="w-5 h-5" />
                </button>
                <button
                  onClick={() => confirmDeleteExam(t)}
                  className="p-2 rounded-full bg-white/20 hover:bg-white/30 transition-colors"
                  title="Delete exam"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </motion.section>
  );
};

export default ExamsGrid;

import React, { useEffect, useState, useMemo } from "react";
import axios from "axios";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  Plus,
  Trash2,
  Edit3,
  Eye,
  X,
  Check,
  FilePlus,
} from "lucide-react";
import PageTitle from "./PageTitle";
import ResultsTable from "./ResultsTable";
import ExamsGrid from "./ExamsGrid";
import AddExamForm from "./AddExamForm";
import EditExamModal from "./EditExamModal";
import StudentResultsModal from "./StudentResultsModal";
import DeleteExamModal from "./DeleteExamModal";

export default function ExamsTest({ token: incomingToken }) {
  const [tab, setTab] = useState("results");
  const [loading, setLoading] = useState(false);
  const [tests, setTests] = useState([]);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingTestDoc, setEditingTestDoc] = useState(null);
  const [editingTestId, setEditingTestId] = useState(null);
  const [results, setResults] = useState([]);
  const [resultsQuery, setResultsQuery] = useState({
    search: "",
    testId: "",
    page: 1,
    pageSize: 40,
  });
  const [totalResults, setTotalResults] = useState(0);
  const [totalStudents, setTotalStudents] = useState(0);
  const [questions, setQuestions] = useState([]);
  const [savingQuestions, setSavingQuestions] = useState(false);
  const [newExam, setNewExam] = useState({
    testId: "",
    title: "",
    description: "",
    applicableTo: [],
    questionCount: 30,
    durationMinutes: 60,
  });
  const [creating, setCreating] = useState(false);
  const [deleteModal, setDeleteModal] = useState({ open: false, test: null });
  const [toast, setToast] = useState(null);
  const [selectedStudent, setSelectedStudent] = useState(null);

  const showToast = (type, message, ms = 3000) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), ms);
  };

  const fetchTests = async () => {
    setLoading(true);
    try {
      const res = await axios.get("/aspire/tests");
      setTests(res.data?.data || res.data || []);
    } catch (err) {
      console.error("Fetch tests error:", err);
      showToast("error", "Failed to load tests.");
    } finally {
      setLoading(false);
    }
  };

  const fetchResults = async (opts) => {
    setLoading(true);
    try {
      const q = { ...resultsQuery, ...(opts || {}) };
      const params = new URLSearchParams();
      if (q.search) params.append("search", q.search);
      if (q.testId) params.append("testId", q.testId);
      params.append("page", q.page || 1);
      params.append("pageSize", q.pageSize || 40);

      const res = await axios.get(`/aspire/results?${params.toString()}`);
      setResults(res.data?.data?.items || res.data?.data || res.data || []);
      setTotalResults(res.data?.data?.total || res.data?.total || 0);
      setTotalStudents(res.data?.data?.totalStudents || 0);
      setResultsQuery(q);
    } catch (err) {
      console.error("Fetch results error:", err);
      showToast("error", "Failed to load results.");
    } finally {
      setLoading(false);
    }
  };

  const fetchQuestions = async (testId) => {
    setLoading(true);
    try {
      const res = await axios.get(
        `/aspire/questions?testId=${encodeURIComponent(testId)}`
      );
      const qarr = res.data?.data || res.data || [];
      setQuestions(
        qarr.map((q) => ({
          text: q.text || q.questionText || "",
          options: q.options || ["", "", "", ""],
          correctAnswer: q.correctAnswer || "",
        }))
      );
      setEditingTestId(testId);
      setEditModalOpen(true);
    } catch (err) {
      console.error("Fetch questions error:", err);
      showToast("error", "Failed to load questions.");
    } finally {
      setLoading(false);
    }
  };

  const saveQuestions = async () => {
    if (!editingTestId || !editingTestDoc) return;
    setSavingQuestions(true);
    try {
      const cleaned = questions
        .map((q) => ({
          text: (q.text || "").trim(),
          options: (q.options || []).map((o) => (o || "").trim()),
          correctAnswer: q.correctAnswer || "",
        }))
        .filter((q) => q.text);

      if (editingTestDoc._id) {
        const metaPayload = {
          title: editingTestDoc.title,
          description: editingTestDoc.description,
          applicableTo: editingTestDoc.applicableTo,
          questionCount: editingTestDoc.questionCount,
          durationMinutes: editingTestDoc.durationMinutes,
        };
        await axios.put(
          `/aspire/tests/${encodeURIComponent(editingTestDoc._id)}`,
          metaPayload
        );
      }

      await axios.put(
        `/aspire/questions/${encodeURIComponent(editingTestId)}`,
        { questions: cleaned }
      );

      showToast("success", "Exam saved.");
      await fetchTests();
      setEditModalOpen(false);
      setEditingTestDoc(null);
      setEditingTestId(null);
      setQuestions([]);
    } catch (err) {
      console.error("Save questions error:", err);
      showToast("error", "Failed to save exam.");
    } finally {
      setSavingQuestions(false);
    }
  };

  const createExam = async () => {
    if (
      !newExam.testId ||
      !newExam.title ||
      !newExam.applicableTo ||
      !newExam.applicableTo.length === 0
    ) {
      showToast("error", "Test ID, Title, and Applicable To are required.");
      return;
    }
    setCreating(true);
    try {
      const res = await axios.post(`/aspire/tests`, newExam);
      showToast("success", "Exam created.");
      const created = res.data?.data || res.data;
      await fetchTests();

      const tid = created.testId || newExam.testId;
      const doc = (await axios.get(`/aspire/tests`)).data.data;
      const found = (doc || []).find((x) => x.testId === tid);
      if (found) {
        setEditingTestDoc(found);
      } else {
        setEditingTestDoc({
          testId: newExam.testId,
          title: newExam.title,
          description: newExam.description,
          applicableTo: newExam.applicableTo,
          questionCount: newExam.questionCount,
          durationMinutes: newExam.durationMinutes,
        });
      }
      setNewExam({
        testId: "",
        title: "",
        description: "",
        applicableTo: [],
        questionCount: 30,
        durationMinutes: 60,
      });
      await fetchQuestions(tid);
    } catch (err) {
      console.error("Create exam error:", err);
      showToast("error", "Failed to create exam.");
    } finally {
      setCreating(false);
    }
  };

  const confirmDeleteExam = (test) => {
    setDeleteModal({ open: true, test });
  };

  const doDeleteExam = async () => {
    const test = deleteModal.test;
    if (!test) {
      setDeleteModal({ open: false, test: null });
      return;
    }
    setLoading(true);
    try {
      await axios.delete(
        `/aspire/tests/${encodeURIComponent(test._id || test.testId)}`
      );
      showToast("success", "Exam deleted.");
      setDeleteModal({ open: false, test: null });
      await fetchTests();
    } catch (err) {
      console.error("Delete exam error:", err);
      showToast("error", "Failed to delete exam.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTests();
    fetchResults();
  }, []);

  const groupedResults = useMemo(() => {
    if (!results) return [];

    const studentMap = new Map();
    results.forEach((r) => {
      const studentId = r.userId?._id || r.email; // Fallback to email if userId is not populated
      if (!studentId) return;

      if (!studentMap.has(studentId)) {
        studentMap.set(studentId, {
          studentId,
          studentName: r.userId?.name || r.name || "Unknown Student",
          studentEmail: r.userId?.email || r.email,
          results: [],
        });
      }
      studentMap.get(studentId).results.push(r);
    });

    // Calculate average score for each student
    studentMap.forEach((student) => {
      const totalPercentage = student.results.reduce((acc, r) => {
        const percent = r.totalQuestions
          ? (r.score / r.totalQuestions) * 100
          : 0;
        return acc + percent;
      }, 0);
      student.averageScore = Math.round(
        totalPercentage / student.results.length
      );
    });

    return Array.from(studentMap.values());
  }, [results]);

  const openStudentDetail = (student) => {
    setSelectedStudent(student);
  };

  const setEditingTestDocDetails = (key, value) => {
    setEditingTestDoc((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <div className="w-full max-w-full overflow-x-hidden">
      <PageTitle
        title="Exams"
        right={
          <div className="w-full sm:w-auto">
            <div className="bg-white rounded-xl p-1 grid grid-cols-3 sm:flex shadow-sm border w-full sm:w-auto gap-1">
              <button
                onClick={() => setTab("results")}
                className={`px-2 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors text-center truncate ${
                  tab === "results"
                    ? "bg-indigo-600 text-white shadow-xs"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                Results
              </button>
              <button
                onClick={() => setTab("edit")}
                className={`px-2 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors text-center truncate ${
                  tab === "edit"
                    ? "bg-indigo-600 text-white shadow-xs"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                Edit Exams
              </button>
              <button
                onClick={() => setTab("add")}
                className={`px-2 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors text-center truncate ${
                  tab === "add"
                    ? "bg-indigo-600 text-white shadow-xs"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                Add Exam
              </button>
            </div>
          </div>
        }
      />

      <div className="mt-6">
        <AnimatePresence mode="wait">
          {tab === "results" && (
            <ResultsTable
              groupedResults={groupedResults}
              totalResults={totalResults}
              totalStudents={totalStudents}
              resultsQuery={resultsQuery}
              setResultsQuery={setResultsQuery}
              fetchResults={fetchResults}
              tests={tests}
              openStudentDetail={openStudentDetail}
            />
          )}
          {tab === "edit" && (
            <ExamsGrid
              tests={tests}
              setEditingTestDoc={setEditingTestDoc}
              fetchQuestions={fetchQuestions}
              confirmDeleteExam={confirmDeleteExam}
            />
          )}
          {tab === "add" && (
            <AddExamForm
              newExam={newExam}
              setNewExam={setNewExam}
              createExam={createExam}
              creating={creating}
            />
          )}
        </AnimatePresence>
      </div>

      {selectedStudent && (
        <StudentResultsModal
          student={selectedStudent}
          onClose={() => setSelectedStudent(null)}
        />
      )}

      <EditExamModal
        editModalOpen={editModalOpen}
        editingTestDoc={editingTestDoc}
        setEditModalOpen={setEditModalOpen}
        setEditingTestDoc={setEditingTestDoc}
        saveQuestions={saveQuestions}
        savingQuestions={savingQuestions}
        questions={questions}
        setQuestions={setQuestions}
        setEditingTestDocDetails={setEditingTestDocDetails}
      />

      <DeleteExamModal
        deleteModal={deleteModal}
        setDeleteModal={setDeleteModal}
        doDeleteExam={doDeleteExam}
      />

      {loading && (
        <div className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none bg-black/10">
          <div className="w-12 h-12 rounded-full border-4 border-indigo-200 border-t-indigo-600 animate-spin"></div>
        </div>
      )}

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className={`fixed right-6 bottom-6 z-50 p-4 rounded-lg shadow-lg ${
              toast.type === "success"
                ? "bg-green-600 text-white"
                : "bg-red-600 text-white"
            }`}
          >
            <div className="font-semibold">{toast.message}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

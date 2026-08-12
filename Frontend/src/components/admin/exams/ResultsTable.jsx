import React from "react";
import { motion } from "framer-motion";
import { Search, Eye, BookOpen, ChevronLeft, ChevronRight } from "lucide-react";

const ResultsTable = ({
  groupedResults,
  totalResults,
  totalStudents,
  resultsQuery,
  setResultsQuery,
  fetchResults,
  tests,
  openStudentDetail,
}) => {
  const totalPages = Math.ceil(totalResults / resultsQuery.pageSize);

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setResultsQuery((p) => ({ ...p, page: newPage }));
      fetchResults({ page: newPage });
    }
  };

  return (
    <motion.section
      key="results"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 6 }}
    >
      <div className="bg-white rounded-2xl p-4 shadow-sm border mb-4 flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="flex gap-2 w-full md:w-auto">
          <div className="flex items-center gap-2 border rounded-lg px-3 py-2 bg-slate-50">
            <Search className="w-4 h-4 text-slate-400" />
            <input
              value={resultsQuery.search}
              onChange={(e) => {
                const newSearch = e.target.value;
                setResultsQuery((p) => ({
                  ...p,
                  search: newSearch,
                  page: 1, // Reset to first page on new search
                }));
                fetchResults({ search: newSearch, page: 1 });
              }}
              placeholder="Search by student name..."
              className="outline-none bg-transparent w-56"
            />{" "}
          </div>

          <div className="flex items-center gap-2 border rounded-lg px-3 py-2 bg-slate-50">
            <select
              value={resultsQuery.testId}
              onChange={(e) => {
                const newTestId = e.target.value;
                setResultsQuery((p) => ({
                  ...p,
                  testId: newTestId,
                  page: 1, // Reset to first page on new filter
                }));
                fetchResults({ testId: newTestId, page: 1 });
              }}
              className="bg-transparent outline-none text-sm w-full focus:ring-2 focus:ring-indigo-200 focus:border-indigo-500 transition-all"
            >
              <option value="">All Tests</option>
              {tests.map((test) => (
                <option key={test._id} value={test._id}>
                  {test.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="text-sm font-medium text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full border border-indigo-100">
          {totalStudents || 0} Total Students
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-600 font-semibold">
              <tr>
                <th className="p-3 text-left">Student</th>
                <th className="p-3 text-left">Exams Taken</th>
                <th className="p-3 text-left">Average Score</th>
                <th className="p-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {groupedResults.length > 0 ? (
                groupedResults.map((student) => (
                  <tr
                    key={student.studentId}
                    className="hover:bg-slate-50 transition"
                  >
                    <td className="p-3">
                      <div className="font-medium text-slate-800">
                        {student.studentName}
                      </div>
                      <div className="text-xs text-slate-500">
                        {student.studentEmail}
                      </div>
                    </td>
                    <td className="p-3 text-slate-600">
                      {student.results.length}
                    </td>
                    <td className="p-3 font-medium text-indigo-600">
                      {student.averageScore}%
                    </td>
                    <td className="p-3 text-center">
                      <button
                        onClick={() => openStudentDetail(student)}
                        title="View details"
                        className="p-2 rounded-md bg-white border text-slate-500 hover:bg-indigo-50 hover:text-indigo-600 transition-colors"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="p-8 text-center text-slate-500">
                    No results found for this query.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="p-4 border-t bg-slate-50 flex items-center justify-between">
            <div className="text-sm text-slate-500">
              Page {resultsQuery.page} of {totalPages} ({totalResults} total attempts)
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => handlePageChange(resultsQuery.page - 1)}
                disabled={resultsQuery.page === 1}
                className="p-2 rounded-md border bg-white text-slate-600 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-50"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div className="flex items-center gap-1">
                {[...Array(totalPages)].map((_, i) => {
                  const pageNum = i + 1;
                  // Simple pagination logic to show limited page numbers
                  if (
                    pageNum === 1 ||
                    pageNum === totalPages ||
                    (pageNum >= resultsQuery.page - 1 && pageNum <= resultsQuery.page + 1)
                  ) {
                    return (
                      <button
                        key={pageNum}
                        onClick={() => handlePageChange(pageNum)}
                        className={`w-8 h-8 rounded-md text-sm font-medium transition-colors ${
                          resultsQuery.page === pageNum
                            ? "bg-indigo-600 text-white"
                            : "bg-white border text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        {pageNum}
                      </button>
                    );
                  } else if (
                    pageNum === resultsQuery.page - 2 ||
                    pageNum === resultsQuery.page + 2
                  ) {
                    return <span key={pageNum} className="px-1 text-slate-400">...</span>;
                  }
                  return null;
                })}
              </div>
              <button
                onClick={() => handlePageChange(resultsQuery.page + 1)}
                disabled={resultsQuery.page === totalPages}
                className="p-2 rounded-md border bg-white text-slate-600 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-50"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </motion.section>
  );
};

export default ResultsTable;

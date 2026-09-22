import React from "react";
import { motion } from "framer-motion";
import { Search, Eye, ChevronLeft, ChevronRight } from "lucide-react";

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
      className="w-full max-w-full"
    >
      {/* Search and Filter Toolbar */}
      <div className="bg-white rounded-2xl p-3 sm:p-4 shadow-sm border mb-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between w-full">
        <div className="flex flex-col sm:flex-row gap-2 w-full md:w-auto flex-1">
          <div className="flex items-center gap-2 border rounded-lg px-3 py-2 bg-slate-50 w-full sm:w-64 focus-within:ring-2 focus-within:ring-indigo-500/20 focus-within:border-indigo-500 transition-all">
            <Search className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              value={resultsQuery.search}
              onChange={(e) => {
                const newSearch = e.target.value;
                setResultsQuery((p) => ({
                  ...p,
                  search: newSearch,
                  page: 1,
                }));
                fetchResults({ search: newSearch, page: 1 });
              }}
              placeholder="Search by student name..."
              className="outline-none bg-transparent w-full text-sm text-slate-700 placeholder-slate-400"
            />
          </div>

          <div className="flex items-center gap-2 border rounded-lg px-3 py-2 bg-slate-50 w-full sm:w-48 focus-within:ring-2 focus-within:ring-indigo-500/20 focus-within:border-indigo-500 transition-all">
            <select
              value={resultsQuery.testId}
              onChange={(e) => {
                const newTestId = e.target.value;
                setResultsQuery((p) => ({
                  ...p,
                  testId: newTestId,
                  page: 1,
                }));
                fetchResults({ testId: newTestId, page: 1 });
              }}
              className="bg-transparent outline-none text-sm w-full text-slate-700 cursor-pointer"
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

        <div className="text-xs sm:text-sm font-medium text-indigo-600 bg-indigo-50 px-3 py-1.5 rounded-full border border-indigo-100 self-start md:self-auto shrink-0">
          {totalStudents || 0} Total Students
        </div>
      </div>

      {/* Mobile Student Cards View (320px - 767px) */}
      <div className="block md:hidden space-y-3 mb-4">
        {groupedResults.length > 0 ? (
          groupedResults.map((student) => (
            <div
              key={student.studentId}
              className="bg-white rounded-xl p-4 shadow-sm border border-slate-200 flex flex-col gap-3 transition hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <h4 className="font-semibold text-slate-800 text-sm truncate">
                    {student.studentName}
                  </h4>
                  <p className="text-xs text-slate-500 truncate mt-0.5">
                    {student.studentEmail}
                  </p>
                </div>
                <span className="bg-indigo-50 text-indigo-700 text-xs font-bold px-2.5 py-1 rounded-full border border-indigo-100 shrink-0">
                  Avg: {student.averageScore}%
                </span>
              </div>

              <div className="flex items-center justify-between pt-2.5 border-t border-slate-100 text-xs text-slate-600">
                <div className="flex items-center gap-1.5 font-medium">
                  <span>Exams Taken:</span>
                  <span className="font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded-md">
                    {student.results.length}
                  </span>
                </div>
                <button
                  onClick={() => openStudentDetail(student)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-600 font-semibold hover:bg-indigo-100 transition-colors text-xs cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" /> View Details
                </button>
              </div>
            </div>
          ))
        ) : (
          <div className="bg-white rounded-xl p-8 text-center text-slate-500 border">
            No results found for this query.
          </div>
        )}
      </div>

      {/* Desktop Table View (>= 768px) */}
      <div className="hidden md:block bg-white rounded-2xl shadow-sm border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="p-3.5 text-left">Student</th>
                <th className="p-3.5 text-left">Exams Taken</th>
                <th className="p-3.5 text-left">Average Score</th>
                <th className="p-3.5 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {groupedResults.length > 0 ? (
                groupedResults.map((student) => (
                  <tr
                    key={student.studentId}
                    className="hover:bg-slate-50/80 transition"
                  >
                    <td className="p-3.5">
                      <div className="font-medium text-slate-800">
                        {student.studentName}
                      </div>
                      <div className="text-xs text-slate-500">
                        {student.studentEmail}
                      </div>
                    </td>
                    <td className="p-3.5 text-slate-600">
                      {student.results.length}
                    </td>
                    <td className="p-3.5 font-medium text-indigo-600">
                      {student.averageScore}%
                    </td>
                    <td className="p-3.5 text-center">
                      <button
                        onClick={() => openStudentDetail(student)}
                        title="View details"
                        className="p-2 rounded-md bg-white border text-slate-500 hover:bg-indigo-50 hover:text-indigo-600 transition-colors cursor-pointer"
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
      </div>

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="mt-4 bg-white rounded-xl p-3 sm:p-4 border shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-xs sm:text-sm text-slate-500 text-center sm:text-left">
            Page {resultsQuery.page} of {totalPages} ({totalResults} total attempts)
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => handlePageChange(resultsQuery.page - 1)}
              disabled={resultsQuery.page === 1}
              className="p-2 rounded-md border bg-white text-slate-600 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-50 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-1">
              {[...Array(totalPages)].map((_, i) => {
                const pageNum = i + 1;
                if (
                  pageNum === 1 ||
                  pageNum === totalPages ||
                  (pageNum >= resultsQuery.page - 1 && pageNum <= resultsQuery.page + 1)
                ) {
                  return (
                    <button
                      key={pageNum}
                      onClick={() => handlePageChange(pageNum)}
                      className={`w-8 h-8 rounded-md text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                        resultsQuery.page === pageNum
                          ? "bg-indigo-600 text-white shadow-xs"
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
                  return (
                    <span key={pageNum} className="px-1 text-slate-400 text-xs">
                      ...
                    </span>
                  );
                }
                return null;
              })}
            </div>
            <button
              onClick={() => handlePageChange(resultsQuery.page + 1)}
              disabled={resultsQuery.page === totalPages}
              className="p-2 rounded-md border bg-white text-slate-600 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-50 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </motion.section>
  );
};

export default ResultsTable;

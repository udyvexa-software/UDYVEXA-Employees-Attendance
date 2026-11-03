import React, { useState, useEffect, useCallback } from "react";
import {
  UserPlus,
  FileSpreadsheet,
  Search,
  Calendar,
  X,
  Eye,
  Edit2,
  Trash2,
  AlertCircle,
  RefreshCw,
  Users,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Database,
  Phone,
  Mail,
  CalendarDays,
  ShieldAlert,
} from "lucide-react";
import axios from "../../../axiosConfig";
import AddStudentModal from "./student-onboarding/AddStudentModal";
import UploadStudentSheetModal from "./student-onboarding/UploadStudentSheetModal";

export default function StudentOnboardingSection() {
  const [students, setStudents] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [tableMissing, setTableMissing] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [toastMessage, setToastMessage] = useState(null);

  // Filters & Pagination
  const [search, setSearch] = useState("");
  const [admissionDate, setAdmissionDate] = useState("");
  const [page, setPage] = useState(1);
  const limit = 10;

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [viewingStudent, setViewingStudent] = useState(null);
  const [deletingStudent, setDeletingStudent] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Trigger Toast Notification
  const showToast = (message, type = "success") => {
    setToastMessage({ message, type });
    setTimeout(() => {
      setToastMessage(null);
    }, 4500);
  };

  // Fetch Students
  const fetchStudents = useCallback(async () => {
    setLoading(true);
    setErrorMessage("");
    try {
      const params = {
        page,
        limit,
      };
      if (search.trim()) params.search = search.trim();
      if (admissionDate) params.admissionDate = admissionDate;

      const res = await axios.get("/student-onboarding", { params });

      if (res.data?.tableMissing) {
        setTableMissing(true);
        setStudents([]);
        setTotalCount(0);
      } else {
        setTableMissing(false);
        setStudents(res.data?.data || []);
        setTotalCount(res.data?.totalCount || 0);
      }
    } catch (err) {
      console.error("Fetch students error:", err);
      const msg =
        err.response?.data?.message ||
        err.message ||
        "Failed to load student onboarding records";
      setErrorMessage(msg);
    } finally {
      setLoading(false);
    }
  }, [page, search, admissionDate]);

  useEffect(() => {
    fetchStudents();
  }, [fetchStudents]);

  // Handle Save (Add / Edit)
  const handleSaveStudent = async (payload, id) => {
    if (id) {
      // Edit
      const res = await axios.put(`/student-onboarding/${id}`, payload);
      showToast("Student details updated successfully.", "success");
      fetchStudents();
      return res.data;
    } else {
      // Add
      const res = await axios.post("/student-onboarding", payload);
      showToast("Student onboarded successfully.", "success");
      setPage(1);
      fetchStudents();
      return res.data;
    }
  };

  // Handle Delete
  const handleConfirmDelete = async () => {
    if (!deletingStudent?.id) return;
    setIsDeleting(true);
    try {
      await axios.delete(`/student-onboarding/${deletingStudent.id}`);
      showToast(`Student "${deletingStudent.student_name}" removed successfully.`, "success");
      setDeletingStudent(null);
      fetchStudents();
    } catch (err) {
      console.error("Delete error:", err);
      const msg = err.response?.data?.message || err.message || "Failed to delete student";
      showToast(msg, "error");
    } finally {
      setIsDeleting(false);
    }
  };

  // Handle Search input change with debounce reset to page 1
  const handleSearchChange = (e) => {
    setSearch(e.target.value);
    setPage(1);
  };

  // Handle Date filter change
  const handleDateFilterChange = (e) => {
    setAdmissionDate(e.target.value);
    setPage(1);
  };

  // Clear filters
  const handleClearFilters = () => {
    setSearch("");
    setAdmissionDate("");
    setPage(1);
  };

  const totalPages = Math.ceil(totalCount / limit) || 1;

  return (
    <div className="space-y-6">
      {/* Toast Notification Alert */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 animate-in slide-in-from-bottom duration-300">
          <div
            className={`flex items-center gap-3 px-4 py-3 rounded-2xl shadow-xl border text-sm font-semibold ${
              toastMessage.type === "success"
                ? "bg-emerald-600 text-white border-emerald-500"
                : "bg-red-600 text-white border-red-500"
            }`}
          >
            {toastMessage.type === "success" ? (
              <CheckCircle2 className="w-5 h-5 shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 shrink-0" />
            )}
            <span>{toastMessage.message}</span>
            <button
              onClick={() => setToastMessage(null)}
              className="ml-2 p-1 hover:bg-white/20 rounded-lg transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Top Banner / Heading & Action Buttons */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl shadow-md border border-slate-200/80">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Student Onboarding
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 font-medium mt-1">
            Manage student registration details and onboard students individually or through bulk uploads.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          <button
            onClick={() => {
              setEditingStudent(null);
              setIsAddModalOpen(true);
            }}
            type="button"
            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-bold shadow-sm transition active:scale-95 cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            + Add Student
          </button>

          <button
            onClick={() => setIsUploadModalOpen(true)}
            type="button"
            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-300 hover:border-indigo-400 hover:bg-indigo-50/40 text-slate-800 text-xs sm:text-sm font-bold shadow-2xs transition active:scale-95 cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            Upload Student Sheet
          </button>
        </div>
      </div>

      {/* SQL Migration Notice if Table Not Yet Created in Supabase */}
      {tableMissing && (
        <div className="p-5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 space-y-3">
          <div className="flex items-center gap-2 font-bold text-sm text-amber-950">
            <Database className="w-5 h-5 text-amber-600" />
            <span>Database Setup Required</span>
          </div>
          <p className="text-xs text-amber-800 leading-relaxed">
            The <code className="bg-amber-100 px-1.5 py-0.5 rounded font-mono font-bold">student_onboarding</code> table does not exist in Supabase yet.
            Please execute the SQL migration script located at:
            <br />
            <strong className="font-mono text-[11px] block mt-1">
              Backend/config/student_onboarding_schema.sql
            </strong>
            inside your <strong>Supabase SQL Editor</strong> to create the table and enable full persistence.
          </p>
          <button
            onClick={fetchStudents}
            className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold transition inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Recheck Database
          </button>
        </div>
      )}

      {/* Search, Filter & Summary Bar */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl shadow-md border border-slate-200/80 space-y-4">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* Search Box */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by student name, mobile, email, or student ID..."
              value={search}
              onChange={handleSearchChange}
              className="w-full pl-10 pr-4 py-2 text-xs sm:text-sm rounded-xl border border-slate-300 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 bg-white outline-none transition"
            />
          </div>

          {/* Admission Date Filter */}
          <div className="flex items-center gap-2">
            <div className="relative">
              <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="date"
                value={admissionDate}
                onChange={handleDateFilterChange}
                title="Filter by Admission Date"
                className="pl-9 pr-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-300 focus:border-indigo-600 bg-white outline-none transition text-slate-700"
              />
            </div>

            {(search || admissionDate) && (
              <button
                onClick={handleClearFilters}
                className="px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 border border-rose-200 rounded-xl transition cursor-pointer"
                title="Clear Filters"
              >
                Clear
              </button>
            )}

            <button
              onClick={fetchStudents}
              className="p-2 border border-slate-300 rounded-xl hover:bg-slate-50 text-slate-600 transition cursor-pointer"
              title="Refresh"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>

        {/* Count summary */}
        <div className="flex items-center justify-between text-xs text-slate-500 font-medium border-t border-slate-100 pt-3">
          <span>
            Showing <strong>{students.length}</strong> of <strong>{totalCount}</strong> total onboarded student(s)
          </span>
          {admissionDate && (
            <span className="text-indigo-600 font-semibold">
              Filtered for Admission: {admissionDate}
            </span>
          )}
        </div>
      </div>

      {/* Student Records Table */}
      <div className="bg-white rounded-2xl shadow-md border border-slate-200/80 overflow-hidden">
        {loading ? (
          <div className="py-20 text-center space-y-3">
            <RefreshCw className="w-8 h-8 text-indigo-600 animate-spin mx-auto" />
            <p className="text-sm font-semibold text-slate-600">Loading student records...</p>
          </div>
        ) : errorMessage ? (
          <div className="p-8 text-center space-y-3">
            <AlertCircle className="w-10 h-10 text-red-500 mx-auto" />
            <p className="text-sm font-bold text-red-700">{errorMessage}</p>
            <button
              onClick={fetchStudents}
              className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold"
            >
              Try Again
            </button>
          </div>
        ) : students.length === 0 ? (
          <div className="py-16 text-center space-y-3 px-4">
            <div className="w-14 h-14 rounded-full bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 mx-auto">
              <Users className="w-7 h-7" />
            </div>
            <h4 className="text-base font-bold text-slate-800">No Students Found</h4>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              {search || admissionDate
                ? "No student records match your current search or date filter. Try clearing filters."
                : "You haven't onboarded any students yet. Use '+ Add Student' or 'Upload Student Sheet' to get started."}
            </p>
            {(search || admissionDate) && (
              <button
                onClick={handleClearFilters}
                className="px-4 py-2 bg-indigo-50 text-indigo-700 rounded-xl text-xs font-bold hover:bg-indigo-100 transition"
              >
                Clear Filters
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead className="bg-slate-50 text-slate-600 uppercase text-[11px] font-bold tracking-wider border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3.5">Student ID</th>
                  <th className="px-4 py-3.5">Student Name</th>
                  <th className="px-4 py-3.5">Mobile Number</th>
                  <th className="px-4 py-3.5">Email Address</th>
                  <th className="px-4 py-3.5">Admission Date</th>
                  <th className="px-4 py-3.5">Created Date</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {students.map((student) => {
                  const createdDate = student.created_at
                    ? new Date(student.created_at).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })
                    : "N/A";

                  return (
                    <tr
                      key={student.id}
                      className="hover:bg-indigo-50/30 transition-colors"
                    >
                      {/* Student ID */}
                      <td className="px-4 py-3.5 font-mono text-xs font-bold text-indigo-700">
                        {student.student_id || "ASP-0000"}
                      </td>

                      {/* Student Name */}
                      <td className="px-4 py-3.5 font-bold text-slate-900">
                        {student.student_name}
                      </td>

                      {/* Mobile */}
                      <td className="px-4 py-3.5 font-mono text-xs text-slate-600">
                        +91 {student.mobile_number}
                      </td>

                      {/* Email */}
                      <td className="px-4 py-3.5 text-xs text-slate-600">
                        {student.email ? (
                          student.email
                        ) : (
                          <span className="text-slate-400 italic">Not provided</span>
                        )}
                      </td>

                      {/* Admission Date */}
                      <td className="px-4 py-3.5 font-mono text-xs text-slate-700 font-semibold">
                        {student.admission_date}
                      </td>

                      {/* Created Date */}
                      <td className="px-4 py-3.5 text-xs text-slate-500">
                        {createdDate}
                      </td>

                      {/* Actions */}
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* View */}
                          <button
                            type="button"
                            onClick={() => setViewingStudent(student)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition cursor-pointer"
                            title="View Student"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          {/* Edit */}
                          <button
                            type="button"
                            onClick={() => {
                              setEditingStudent(student);
                              setIsAddModalOpen(true);
                            }}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition cursor-pointer"
                            title="Edit Student"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>

                          {/* Delete */}
                          <button
                            type="button"
                            onClick={() => setDeletingStudent(student)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                            title="Delete Student"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Controls */}
        {totalCount > 0 && !loading && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-5 py-3.5 border-t border-slate-100 bg-slate-50/50">
            <span className="text-xs text-slate-500 font-medium">
              Page <strong>{page}</strong> of <strong>{totalPages}</strong> (10 per page)
            </span>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                Previous
              </button>

              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition cursor-pointer"
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Add / Edit Student Modal */}
      <AddStudentModal
        isOpen={isAddModalOpen}
        onClose={() => {
          setIsAddModalOpen(false);
          setEditingStudent(null);
        }}
        onStudentSaved={handleSaveStudent}
        editingStudent={editingStudent}
      />

      {/* Bulk Upload Student Sheet Modal */}
      <UploadStudentSheetModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        onImportComplete={() => {
          setPage(1);
          fetchStudents();
        }}
      />

      {/* View Student Modal */}
      {viewingStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-indigo-50/30">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-xs">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Student Details
                  </h3>
                  <p className="text-xs font-mono font-bold text-indigo-600">
                    {viewingStudent.student_id}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setViewingStudent(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                  Full Name
                </span>
                <p className="text-sm font-extrabold text-slate-900">
                  {viewingStudent.student_name}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                  <div className="flex items-center gap-1.5 text-slate-500 font-semibold">
                    <Phone className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Mobile</span>
                  </div>
                  <p className="font-mono font-bold text-slate-800">
                    +91 {viewingStudent.mobile_number}
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                  <div className="flex items-center gap-1.5 text-slate-500 font-semibold">
                    <CalendarDays className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Admission Date</span>
                  </div>
                  <p className="font-mono font-bold text-slate-800">
                    {viewingStudent.admission_date}
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                <div className="flex items-center gap-1.5 text-slate-500 font-semibold">
                  <Mail className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Email Address</span>
                </div>
                <p className="font-semibold text-slate-800 break-all">
                  {viewingStudent.email || (
                    <span className="text-slate-400 font-normal italic">Not provided</span>
                  )}
                </p>
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-400 px-1 pt-2">
                <span>Created: {new Date(viewingStudent.created_at).toLocaleString("en-IN")}</span>
              </div>
            </div>

            <div className="flex justify-end p-4 border-t border-slate-100 bg-slate-50">
              <button
                onClick={() => setViewingStudent(null)}
                className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold hover:bg-indigo-700 transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="relative w-full max-w-sm bg-white rounded-2xl shadow-2xl border border-slate-200 p-6 space-y-4 text-center">
            <div className="w-12 h-12 rounded-full bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-600 mx-auto">
              <ShieldAlert className="w-6 h-6" />
            </div>

            <div>
              <h4 className="text-base font-bold text-slate-900">
                Confirm Deletion
              </h4>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Are you sure you want to delete student record for{" "}
                <strong className="text-slate-800">"{deletingStudent.student_name}"</strong> ({deletingStudent.student_id})? This action cannot be undone.
              </p>
            </div>

            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeletingStudent(null)}
                disabled={isDeleting}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-sm transition disabled:opacity-50 cursor-pointer inline-flex items-center gap-1.5"
              >
                {isDeleting ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    Yes, Delete Record
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

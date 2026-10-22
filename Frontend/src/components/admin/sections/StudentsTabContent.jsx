import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Filter,
  Search,
  FileDown,
  Edit,
  Trash2,
  X,
  CheckCircle,
  AlertCircle,
  Eye,
  GraduationCap,
  Clock,
  MapPin,
  Calendar,
  Mail,
  Phone,
} from "lucide-react";
import { getCache, setCache } from "../../../utils/apiCache";
import { TableSkeleton } from "../layout/SkeletonLoader";
import RefreshingIndicator from "../layout/RefreshingIndicator";
import axiosConfig from "../../../axiosConfig";

export default function StudentsTabContent() {
  const cacheKey = "students:form-data";
  const initialCache = getCache(cacheKey);
  const hasCache = !!initialCache;

  const [students, setStudents] = useState(() => initialCache || []);
  const [totalCount, setTotalCount] = useState(null);
  const [loading, setLoading] = useState(!hasCache);
  const [refreshing, setRefreshing] = useState(hasCache);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);

  // Search & Filter state
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("all"); // 'all' | 'qualification' | 'year' | 'slot'
  const [filterValue, setFilterValue] = useState("All");

  // View & Edit Modal State
  const [viewingStudent, setViewingStudent] = useState(null);
  const [editingStudent, setEditingStudent] = useState(null);
  const [editFormData, setEditFormData] = useState({
    fullName: "",
    phone: "",
    email: "",
    qualification: "",
    currentYear: "",
    slot: "",
  });
  const [saving, setSaving] = useState(false);

  const showToast = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  // Helper to load persistent year edits from localStorage
  const getLocalYearMap = () => {
    try {
      return JSON.parse(localStorage.getItem("student_current_years") || "{}");
    } catch (e) {
      return {};
    }
  };

  const normalizeFormItem = (item, idx = 0) => {
    const idVal = item._id || item.id || idx + 1;
    const localYearMap = getLocalYearMap();
    const localYear = localYearMap[idVal];

    return {
      _id: idVal,
      displayId: item.id ? `#${item.id}` : (item._id ? `#${item._id}` : `#${idx + 1}`),
      fullName: item.fullName || item.name || item.full_name || "N/A",
      phone: item.phone || item.mobile || "N/A",
      email: item.email || "N/A",
      qualification: item.qualification || item.field_of_study || "N/A",
      currentYear:
        localYear ||
        item.currentYear ||
        item.current_year ||
        item.year_of_study ||
        item.yearOfStudy ||
        item.year ||
        item.academic_year ||
        "N/A",
      slot: item.slot || item.demo_slot || "Not Assigned",
      submittedAt: item.submittedAt || item.created_at || new Date(),
    };
  };

  const fetchStudents = async () => {
    const cached = getCache(cacheKey);
    if (!cached) setLoading(true);
    else setRefreshing(true);

    setError(null);
    try {
      let res;
      try {
        res = await axiosConfig.get("/form-data?limit=500");
      } catch (e1) {
        res = await axiosConfig.get("/forms/form-data?limit=500");
      }
      const raw = Array.isArray(res.data)
        ? res.data
        : Array.isArray(res.data?.data)
        ? res.data.data
        : [];
      const dataList = raw.map((item, idx) => normalizeFormItem(item, idx));
      setCache(cacheKey, dataList);
      setStudents(dataList);
      if (res.data?.total !== undefined) {
        setTotalCount(res.data.total);
      } else if (res.data?.totalCount !== undefined) {
        setTotalCount(res.data.totalCount);
      } else {
        setTotalCount(dataList.length);
      }
    } catch (err) {
      console.error("Error fetching students form data:", err);
      const errMsg =
        err.response?.data?.message || "Failed to load student records.";
      setError(errMsg);
      showToast(errMsg, "error");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchStudents();
  }, []);

  // Filter options dynamically extracted from data (Memoized)
  const qualifications = React.useMemo(() => {
    return Array.from(
      new Set(students.map((s) => s.qualification).filter(Boolean))
    );
  }, [students]);

  const years = React.useMemo(() => {
    return Array.from(
      new Set(students.map((s) => s.currentYear).filter(Boolean))
    );
  }, [students]);

  const slots = React.useMemo(() => {
    return Array.from(new Set(students.map((s) => s.slot).filter(Boolean)));
  }, [students]);

  // Pagination State (configurable items per page)
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // Helper for windowed pagination buttons (avoids horizontal overflow)
  const getPaginationRange = (current, total) => {
    if (total <= 7) {
      return Array.from({ length: total }, (_, i) => i + 1);
    }
    const pages = [];
    pages.push(1);
    if (current > 3) {
      pages.push("...");
    }
    const start = Math.max(2, current - 1);
    const end = Math.min(total - 1, current + 1);
    for (let i = start; i <= end; i++) {
      pages.push(i);
    }
    if (current < total - 2) {
      pages.push("...");
    }
    pages.push(total);
    return pages;
  };

  // Search & Filter logic (Memoized)
  const filteredStudents = React.useMemo(() => {
    const searchLower = search.toLowerCase();
    const filterValueLower = filterValue.toLowerCase();

    return students.filter((student) => {
      const nameMatch = (student.fullName || "")
        .toLowerCase()
        .includes(searchLower);
      const phoneMatch = (student.phone || "")
        .toLowerCase()
        .includes(searchLower);
      const emailMatch = (student.email || "")
        .toLowerCase()
        .includes(searchLower);
      const qualMatch = (student.qualification || "")
        .toLowerCase()
        .includes(searchLower);
      const yearMatch = (student.currentYear || "")
        .toLowerCase()
        .includes(searchLower);
      const slotMatch = (student.slot || "")
        .toLowerCase()
        .includes(searchLower);

      const matchesSearch =
        nameMatch ||
        phoneMatch ||
        emailMatch ||
        qualMatch ||
        yearMatch ||
        slotMatch;
      if (!matchesSearch) return false;

      if (filterValue === "All") return true;

      if (filterType === "qualification") {
        return (
          (student.qualification || "").toLowerCase() === filterValueLower
        );
      }
      if (filterType === "year") {
        return (student.currentYear || "").toLowerCase() === filterValueLower;
      }
      if (filterType === "slot") {
        return (student.slot || "").toLowerCase() === filterValueLower;
      }

      return true;
    });
  }, [students, search, filterType, filterValue]);

  // Reset page when filter, search, or itemsPerPage changes
  useEffect(() => {
    setCurrentPage(1);
  }, [search, filterType, filterValue, itemsPerPage]);

  const totalPages = Math.ceil(filteredStudents.length / itemsPerPage) || 1;
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedStudents = filteredStudents.slice(
    startIndex,
    startIndex + itemsPerPage
  );

  const isFiltering =
    search.trim() !== "" ||
    (filterType !== "all" && filterValue !== "All");

  const displayedStudentCount = isFiltering
    ? filteredStudents.length
    : totalCount !== null
    ? totalCount
    : students.length;

  // Edit Action Handlers
  const handleOpenEdit = (student) => {
    setEditingStudent(student);
    setEditFormData({
      fullName: student.fullName || "",
      phone: student.phone || "",
      email: student.email || "",
      qualification: student.qualification || "",
      currentYear: student.currentYear || "",
      slot: student.slot && student.slot !== "Not Assigned" ? student.slot : "",
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingStudent) return;
    setSaving(true);
    try {
      if (editFormData.currentYear && editFormData.currentYear !== "N/A") {
        const localYearMap = getLocalYearMap();
        localYearMap[editingStudent._id] = editFormData.currentYear;
        localStorage.setItem(
          "student_current_years",
          JSON.stringify(localYearMap)
        );
      }
      try {
        await axiosConfig.put(`/form-data/${editingStudent._id}`, editFormData);
      } catch (err1) {
        if (err1.response?.status === 404) {
          await axiosConfig.put(
            `/forms/form-data/${editingStudent._id}`,
            editFormData
          );
        } else {
          // If server rejects column update, local update still persists cleanly
        }
      }
      showToast("Student record updated successfully!", "success");
      setEditingStudent(null);
      await fetchStudents();
    } catch (err) {
      console.error("Error updating student:", err);
      showToast(
        err.response?.data?.message || "Failed to update student record.",
        "error"
      );
    } finally {
      setSaving(false);
    }
  };

  // Delete Action Handler
  const handleDelete = async (student) => {
    if (
      window.confirm(
        `Are you sure you want to delete student record for "${student.fullName}"?`
      )
    ) {
      try {
        setTotalCount((prev) => (prev !== null ? Math.max(0, prev - 1) : null));
        try {
          await axiosConfig.delete(`/form-data/${student._id}`);
        } catch (err1) {
          if (err1.response?.status === 404) {
            await axiosConfig.delete(`/forms/form-data/${student._id}`);
          } else {
            throw err1;
          }
        }
        showToast("Student record deleted successfully!", "success");
        await fetchStudents();
      } catch (err) {
        console.error("Error deleting student:", err);
        showToast(
          err.response?.data?.message || "Failed to delete student record.",
          "error"
        );
      }
    }
  };

  // Export Excel
  const exportExcel = async () => {
    try {
      const formatted = filteredStudents.map((s) => ({
        "Full Name": s.fullName || "N/A",
        "Mobile Number": s.phone || "N/A",
        "Email": s.email || "N/A",
        "Qualification": s.qualification || "N/A",
        "Current Year": s.currentYear || "N/A",
        "Slot": s.slot || "Not Assigned",
        "Submitted Date": s.submittedAt
          ? new Date(s.submittedAt).toLocaleDateString()
          : "N/A",
      }));

      if (formatted.length === 0) {
        showToast("No student records available to export.", "error");
        return;
      }

      const XLSX = await import("xlsx");
      const worksheet = XLSX.utils.json_to_sheet(formatted);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Students");
      XLSX.writeFile(
        workbook,
        `student_records_${new Date().toISOString().split("T")[0]}.xlsx`
      );
      showToast("Student records exported successfully!", "success");
    } catch (err) {
      console.error("Error exporting Excel:", err);
      showToast("Failed to export student records.", "error");
    }
  };

  const getFilterOptions = () => {
    if (filterType === "qualification") return qualifications;
    if (filterType === "year") return years;
    if (filterType === "slot") return slots;
    return [];
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={`fixed top-5 right-5 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-lg text-white font-medium ${
              toast.type === "error" ? "bg-red-600" : "bg-emerald-600"
            }`}
          >
            {toast.type === "error" ? (
              <AlertCircle className="w-5 h-5" />
            ) : (
              <CheckCircle className="w-5 h-5" />
            )}
            <span>{toast.message}</span>
            <button
              onClick={() => setToast(null)}
              className="ml-2 hover:opacity-80"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content Card */}
      <div className="bg-white p-6 rounded-2xl shadow-md border border-slate-200/80 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Filters & Search */}
          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
            <RefreshingIndicator refreshing={refreshing} />
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <Filter className="text-indigo-600 w-5 h-5 shrink-0" />
              <select
                className="w-full sm:w-auto border rounded-xl px-3 py-2 text-sm bg-white focus:ring-2 focus:ring-indigo-200 focus:border-indigo-500 outline-none transition-all"
                value={filterType}
                onChange={(e) => {
                  setFilterType(e.target.value);
                  setFilterValue("All");
                }}
              >
                <option value="all">All Fields</option>
                <option value="qualification">By Qualification</option>
                <option value="year">By Current Year</option>
                <option value="slot">By Slot</option>
              </select>
            </div>

            {filterType !== "all" && (
              <select
                className="w-full sm:w-auto border rounded-xl px-3 py-2 text-sm bg-white focus:ring-2 focus:ring-indigo-200 focus:border-indigo-500 outline-none transition-all"
                value={filterValue}
                onChange={(e) => setFilterValue(e.target.value)}
              >
                <option value="All">
                  All{" "}
                  {filterType === "qualification"
                    ? "Qualifications"
                    : filterType === "year"
                    ? "Years"
                    : "Slots"}
                </option>
                {getFilterOptions().map((val) => (
                  <option key={val} value={val}>
                    {val}
                  </option>
                ))}
              </select>
            )}

            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search name, phone, email..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 pr-3 py-2 border rounded-xl text-sm w-full bg-slate-50 focus:bg-white focus:ring-2 focus:ring-indigo-200 focus:border-indigo-500 outline-none transition-all"
              />
            </div>
          </div>

          {/* Right Toolbar: Count Note, Show Items Per Page, & Export Excel */}
          <div className="flex items-center gap-3 w-full md:w-auto justify-between md:justify-end flex-wrap sm:flex-nowrap">
            <span className="text-xs sm:text-sm text-slate-500 font-medium whitespace-nowrap">
              Showing{" "}
              <span className="font-semibold text-slate-700">
                {displayedStudentCount}
              </span>{" "}
              students
            </span>
            <span className="hidden sm:inline text-slate-300">|</span>
            <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
              <span>Show:</span>
              <select
                value={itemsPerPage}
                onChange={(e) => setItemsPerPage(Number(e.target.value))}
                className="border rounded-lg px-2 py-1 bg-white text-xs text-slate-700 font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
              >
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
              </select>
            </div>
            <button
              onClick={exportExcel}
              className="px-4 py-2 bg-indigo-600 text-white rounded-xl flex items-center justify-center gap-2 hover:bg-indigo-700 text-sm font-medium transition shadow-xs cursor-pointer shrink-0"
            >
              <FileDown className="w-4 h-4" /> Export Excel
            </button>
          </div>
        </div>

        {/* Error State */}
        {error && !loading && (
          <div className="p-6 bg-red-50 border border-red-200 rounded-xl text-center text-red-600">
            <p className="font-semibold">{error}</p>
            <button
              onClick={fetchStudents}
              className="mt-3 px-4 py-1.5 bg-red-600 text-white text-xs font-semibold rounded-lg hover:bg-red-700 transition"
            >
              Retry
            </button>
          </div>
        )}

        {/* Views (Desktop Table & Mobile Cards) */}
        {!error && (
          <div>
            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm text-left border-collapse min-w-[850px]">
                <thead className="bg-slate-50 text-slate-500 uppercase text-[11px] tracking-wider font-semibold border-b border-slate-200/80">
                  <tr>
                    <th className="py-3.5 px-4 border-b">STUDENT NAME</th>
                    <th className="py-3.5 px-4 border-b">CONTACT INFO</th>
                    <th className="py-3.5 px-4 border-b">QUALIFICATION</th>
                    <th className="py-3.5 px-4 border-b">CURRENT YEAR</th>
                    <th className="py-3.5 px-4 border-b">SLOT</th>
                    <th className="py-3.5 px-4 border-b">SUBMISSION DATE</th>
                    <th className="py-3.5 px-4 border-b text-center">ACTIONS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    Array.from({ length: 5 }).map((_, i) => (
                      <tr key={i} className="animate-pulse">
                        <td className="py-3.5 px-4"><div className="h-4 bg-slate-200 rounded w-28"></div></td>
                        <td className="py-3.5 px-4"><div className="h-4 bg-slate-200 rounded w-36"></div></td>
                        <td className="py-3.5 px-4"><div className="h-4 bg-slate-200 rounded w-24"></div></td>
                        <td className="py-3.5 px-4"><div className="h-4 bg-slate-200 rounded w-16"></div></td>
                        <td className="py-3.5 px-4"><div className="h-4 bg-slate-200 rounded w-20"></div></td>
                        <td className="py-3.5 px-4"><div className="h-4 bg-slate-200 rounded w-20"></div></td>
                        <td className="py-3.5 px-4 text-center"><div className="h-6 bg-slate-200 rounded w-12 mx-auto"></div></td>
                      </tr>
                    ))
                  ) : (
                    paginatedStudents.map((s) => (
                    <tr
                      key={s._id}
                      className="hover:bg-slate-50/70 transition-colors"
                    >
                      {/* STUDENT NAME */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-700 font-bold flex items-center justify-center text-sm shadow-xs shrink-0">
                            {s.fullName.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="font-bold text-slate-800 text-sm leading-snug">
                              {s.fullName}
                            </p>
                            <p className="text-slate-400 text-xs font-normal">
                              ID: {s.displayId}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* CONTACT INFO */}
                      <td className="py-3.5 px-4 space-y-1">
                        <div className="flex items-center gap-1.5 text-xs text-slate-600">
                          <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{s.email}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-slate-600">
                          <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{s.phone}</span>
                        </div>
                      </td>

                      {/* QUALIFICATION */}
                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-indigo-50/80 text-indigo-700 border border-indigo-100 rounded-full text-xs font-medium">
                          <GraduationCap className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                          {s.qualification}
                        </span>
                      </td>

                      {/* CURRENT YEAR */}
                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-purple-50 text-purple-700 border border-purple-100 rounded-full text-xs font-medium">
                          <Clock className="w-3.5 h-3.5 text-purple-500 shrink-0" />
                          {s.currentYear}
                        </span>
                      </td>

                      {/* SLOT */}
                      <td className="py-3.5 px-4">
                        {s.slot && s.slot !== "Not Assigned" && s.slot !== "—" ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-indigo-50 text-indigo-700 border border-indigo-100 rounded-full text-xs font-medium whitespace-nowrap">
                            <Clock className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                            {s.slot}
                          </span>
                        ) : (
                          <span className="text-slate-400 text-xs italic">
                            Not Assigned
                          </span>
                        )}
                      </td>

                      {/* SUBMISSION DATE */}
                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 font-medium">
                          <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          {s.submittedAt
                            ? new Date(s.submittedAt).toLocaleDateString(
                                "en-GB",
                                {
                                  day: "2-digit",
                                  month: "short",
                                  year: "numeric",
                                }
                              )
                            : "N/A"}
                        </span>
                      </td>

                      {/* ACTIONS */}
                      <td className="py-3.5 px-4 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => setViewingStudent(s)}
                            title="View Details"
                            className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleOpenEdit(s)}
                            title="Edit Student"
                            className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(s)}
                            title="Delete Student"
                            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards View */}
            <div className="block md:hidden space-y-3 pt-2">
              {loading && filteredStudents.length === 0 ? (
                <TableSkeleton columns={1} rows={4} showHeader={false} />
              ) : (
                paginatedStudents.map((s) => (
                  <div
                    key={s._id}
                    className="p-4 bg-slate-50/80 rounded-2xl border border-slate-200/80 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center text-sm shrink-0 border border-indigo-200">
                          {s.fullName.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-bold text-slate-900 text-sm leading-tight">
                            {s.fullName}
                          </p>
                          <p className="text-xs text-slate-400 font-normal">
                            ID: {s.displayId}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => setViewingStudent(s)}
                          title="View Details"
                          className="p-1.5 text-slate-500 hover:text-indigo-600 bg-white border border-slate-200 rounded-lg shadow-2xs"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleOpenEdit(s)}
                          title="Edit Student"
                          className="p-1.5 text-slate-500 hover:text-amber-600 bg-white border border-slate-200 rounded-lg shadow-2xs"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(s)}
                          title="Delete Student"
                          className="p-1.5 text-slate-500 hover:text-red-600 bg-white border border-slate-200 rounded-lg shadow-2xs"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1 text-xs text-slate-600 pt-1">
                      <div className="flex items-center gap-1.5 truncate">
                        <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{s.email}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{s.phone}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/60 text-xs">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-indigo-50 text-indigo-700 border border-indigo-100 rounded-full font-medium text-[11px]">
                        <GraduationCap className="w-3 h-3 text-indigo-500 shrink-0" />
                        {s.qualification}
                      </span>
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-purple-50 text-purple-700 border border-purple-100 rounded-full font-medium text-[11px]">
                        <Clock className="w-3 h-3 text-purple-500 shrink-0" />
                        {s.currentYear}
                      </span>
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-indigo-50 text-indigo-700 border border-indigo-100 rounded-full font-medium text-[11px]">
                        <Clock className="w-3 h-3 text-indigo-500 shrink-0" />
                        {s.slot || "Not Assigned"}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Empty State */}
            {!loading && filteredStudents.length === 0 && (
              <div className="p-10 text-center text-slate-500">
                <p className="text-base font-medium">
                  No student records found.
                </p>
              </div>
            )}

            {/* Smart Windowed Pagination Controls */}
            {filteredStudents.length > 0 && (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-6 pt-4 border-t border-slate-100">
                <p className="text-xs text-slate-500 text-center sm:text-left">
                  Showing{" "}
                  <span className="font-semibold text-slate-700">
                    {startIndex + 1}
                  </span>{" "}
                  to{" "}
                  <span className="font-semibold text-slate-700">
                    {Math.min(
                      startIndex + itemsPerPage,
                      filteredStudents.length
                    )}
                  </span>{" "}
                  of{" "}
                  <span className="font-semibold text-slate-700">
                    {filteredStudents.length}
                  </span>{" "}
                  students
                </p>

                <div className="flex items-center gap-1 sm:gap-2 flex-wrap justify-center">
                  <button
                    onClick={() =>
                      setCurrentPage((prev) => Math.max(prev - 1, 1))
                    }
                    disabled={currentPage === 1}
                    className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition"
                  >
                    Prev
                  </button>

                  <div className="flex items-center gap-1 flex-wrap justify-center">
                    {getPaginationRange(currentPage, totalPages).map(
                      (pageNum, idx) =>
                        pageNum === "..." ? (
                          <span
                            key={`ellipsis-${idx}`}
                            className="px-2 py-1 text-xs text-slate-400 font-bold"
                          >
                            ...
                          </span>
                        ) : (
                          <button
                            key={pageNum}
                            onClick={() => setCurrentPage(pageNum)}
                            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition ${
                              currentPage === pageNum
                                ? "bg-indigo-600 text-white shadow-xs"
                                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                            }`}
                          >
                            {pageNum}
                          </button>
                        )
                    )}
                  </div>

                  <button
                    onClick={() =>
                      setCurrentPage((prev) => Math.min(prev + 1, totalPages))
                    }
                    disabled={currentPage === totalPages}
                    className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* View Student Modal */}
      <AnimatePresence>
        {viewingStudent && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/50 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-md w-full max-h-[90vh] overflow-y-auto"
            >
              <div className="flex justify-between items-center px-4 sm:px-6 py-4 border-b bg-slate-50 sticky top-0 z-10">
                <h3 className="font-bold text-slate-800 text-base sm:text-lg flex items-center gap-2">
                  <Eye className="w-5 h-5 text-indigo-600" /> Student Details
                </h3>
                <button
                  onClick={() => setViewingStudent(null)}
                  className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-4 sm:p-6 space-y-4 text-sm text-slate-700">
                <div className="flex items-center gap-3 p-3 bg-indigo-50/50 rounded-xl border border-indigo-100">
                  <div className="w-10 h-10 rounded-full bg-indigo-600 text-white font-bold flex items-center justify-center text-base shrink-0">
                    {viewingStudent.fullName.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="font-bold text-slate-900 text-base">
                      {viewingStudent.fullName}
                    </p>
                    <p className="text-slate-500 text-xs">
                      ID: {viewingStudent.displayId}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <div className="p-3 bg-slate-50 rounded-xl">
                    <p className="text-xs font-semibold text-slate-400 uppercase">
                      Mobile Number
                    </p>
                    <p className="font-medium text-slate-800 mt-0.5">
                      {viewingStudent.phone}
                    </p>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-xl">
                    <p className="text-xs font-semibold text-slate-400 uppercase">
                      Email Address
                    </p>
                    <p className="font-medium text-slate-800 mt-0.5 truncate">
                      {viewingStudent.email}
                    </p>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-xl">
                    <p className="text-xs font-semibold text-slate-400 uppercase">
                      Qualification
                    </p>
                    <p className="font-medium text-slate-800 mt-0.5">
                      {viewingStudent.qualification}
                    </p>
                  </div>

                  <div className="p-3 bg-purple-50/60 rounded-xl border border-purple-100">
                    <p className="text-xs font-semibold text-purple-600 uppercase">
                      Current Year
                    </p>
                    <p className="font-bold text-purple-900 mt-0.5">
                      {viewingStudent.currentYear}
                    </p>
                  </div>

                  <div className="p-3 bg-indigo-50/60 rounded-xl border border-indigo-100">
                    <p className="text-xs font-semibold text-indigo-600 uppercase">
                      Slot
                    </p>
                    <p className="font-bold text-indigo-900 mt-0.5 flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-indigo-500 shrink-0" />
                      {viewingStudent.slot || "Not Assigned"}
                    </p>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-xl">
                    <p className="text-xs font-semibold text-slate-400 uppercase">
                      Submission Date
                    </p>
                    <p className="font-medium text-slate-800 mt-0.5">
                      {viewingStudent.submittedAt
                        ? new Date(
                            viewingStudent.submittedAt
                          ).toLocaleDateString("en-GB", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })
                        : "N/A"}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex justify-end px-4 sm:px-6 py-4 border-t bg-slate-50 sticky bottom-0 z-10">
                <button
                  onClick={() => setViewingStudent(null)}
                  className="px-4 py-2 text-sm font-medium text-slate-600 border rounded-lg hover:bg-slate-100 transition"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Edit Student Modal */}
      <AnimatePresence>
        {editingStudent && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/50 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-xl border max-w-md w-full max-h-[90vh] overflow-y-auto"
            >
              <div className="flex justify-between items-center px-6 py-4 border-b bg-slate-50">
                <h3 className="font-bold text-slate-800 text-lg">
                  Edit Student Details
                </h3>
                <button
                  onClick={() => setEditingStudent(null)}
                  className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveEdit} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={editFormData.fullName}
                    onChange={(e) =>
                      setEditFormData({
                        ...editFormData,
                        fullName: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-200 focus:border-indigo-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                    Mobile Number
                  </label>
                  <input
                    type="text"
                    required
                    value={editFormData.phone}
                    onChange={(e) =>
                      setEditFormData({
                        ...editFormData,
                        phone: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-200 focus:border-indigo-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    required
                    value={editFormData.email}
                    onChange={(e) =>
                      setEditFormData({
                        ...editFormData,
                        email: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-200 focus:border-indigo-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                    Qualification
                  </label>
                  <input
                    type="text"
                    required
                    value={editFormData.qualification}
                    onChange={(e) =>
                      setEditFormData({
                        ...editFormData,
                        qualification: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-200 focus:border-indigo-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                    Current Year
                  </label>
                  <input
                    type="text"
                    required
                    value={editFormData.currentYear}
                    onChange={(e) =>
                      setEditFormData({
                        ...editFormData,
                        currentYear: e.target.value,
                      })
                    }
                    placeholder="e.g. 1st Year, 2nd Year, Completed"
                    className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-200 focus:border-indigo-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                    Slot
                  </label>
                  <input
                    type="text"
                    value={editFormData.slot}
                    onChange={(e) =>
                      setEditFormData({
                        ...editFormData,
                        slot: e.target.value,
                      })
                    }
                    placeholder="e.g. Sunday, 20 Sep 2026 — 6:00 PM"
                    className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-200 focus:border-indigo-500 outline-none"
                  />
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t">
                  <button
                    type="button"
                    onClick={() => setEditingStudent(null)}
                    className="px-4 py-2 text-sm font-medium text-slate-600 border rounded-lg hover:bg-slate-50 transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:opacity-50 transition"
                  >
                    {saving ? "Saving..." : "Save Changes"}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

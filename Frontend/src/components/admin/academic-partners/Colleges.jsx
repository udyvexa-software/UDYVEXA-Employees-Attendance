import React, { useEffect, useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import axiosConfig from "../../../axiosConfig";
import EditDataModal from "./EditDataModal";
import AddDataSelectionModal from "./AddDataSelectionModal";
import UploadJsonModal from "./UploadJsonModal";
import { Search, Plus, Trash2, Edit3, CheckCircle, AlertCircle, X } from "lucide-react";
import { getCache, setCache } from "../../../utils/apiCache";
import RefreshingIndicator from "../layout/RefreshingIndicator";
import { CardGridSkeleton } from "../layout/SkeletonLoader";

const newCollegeTemplate = {
  title: "New College",
  location: "City, State",
  rating: 4.0,
  reviewsCount: 10,
  nirfRank: "50",
  type: "Private",
  total_fee: "₹1,50,000",
  certificate_grade: "A+",
  fields: ["Engineering", "Management"],
  aspire_benefits: ["Scholarship Support", "100% Placement Assistance"],
  avg_package: "₹6.5 LPA",
  highest_package: "₹18 LPA",
  plan: "Elite",
  description: "College description and details.",
  mainImageUrl: "https://images.unsplash.com/photo-1562774053-701939374585?w=500",
  overviewDescription: {},
  coursesAndFees: {},
  facultyList: [],
  admissionDetails: {},
  hostelDetails: {},
  placements: {},
  reviews: [],
  shorts: [],
  videoReviews: [],
};

export default function Colleges() {
  const cacheKey = "academic-partners:colleges";
  const initialCache = getCache(cacheKey);
  const hasCache = !!initialCache;

  const [colleges, setColleges] = useState(() => initialCache || []);
  const [loading, setLoading] = useState(!hasCache);
  const [refreshing, setRefreshing] = useState(hasCache);
  const [searchQuery, setSearchQuery] = useState("");
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isSelectionModalOpen, setIsSelectionModalOpen] = useState(false);
  const [isJsonModalOpen, setIsJsonModalOpen] = useState(false);
  const [editingData, setEditingData] = useState(null);
  const [isCreating, setIsCreating] = useState(false);
  const [toast, setToast] = useState(null);

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  const showToast = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchColleges = async () => {
    const cached = getCache(cacheKey);
    if (!cached) setLoading(true);
    else setRefreshing(true);

    try {
      const res = await axiosConfig.get("/academic-partners/colleges");
      const dataList = Array.isArray(res.data) ? res.data : [];
      setCache(cacheKey, dataList);
      setColleges(dataList);
    } catch (err) {
      console.error("Error fetching colleges:", err);
      showToast("Failed to load colleges data.", "error");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchColleges();
  }, []);

  const handleEdit = (college) => {
    setIsCreating(false);
    setEditingData(college);
    setIsEditModalOpen(true);
  };

  const handleAdd = () => {
    setIsSelectionModalOpen(true);
  };

  const handleDelete = async (college) => {
    if (
      window.confirm(
        `Are you sure you want to delete "${college.title}"?`
      )
    ) {
      try {
        await axiosConfig.delete(`/academic-partners/colleges/${college._id}`);
        showToast("College deleted successfully!", "success");
        await fetchColleges();
      } catch (err) {
        console.error("Error deleting college:", err);
        showToast("Failed to delete college.", "error");
      }
    }
  };

  const handleCloseModals = () => {
    setIsEditModalOpen(false);
    setIsSelectionModalOpen(false);
    setIsJsonModalOpen(false);
    setEditingData(null);
  };

  const handleSave = async (editedData) => {
    try {
      if (isCreating) {
        await axiosConfig.post("/academic-partners/colleges", editedData);
        showToast("College created successfully!", "success");
      } else {
        await axiosConfig.put(`/academic-partners/colleges/${editedData._id}`, editedData);
        showToast("College updated successfully!", "success");
      }
      await fetchColleges();
      handleCloseModals();
    } catch (error) {
      console.error("Error saving college:", error);
      showToast(error.response?.data?.message || "Failed to save college details.", "error");
    }
  };

  const filteredColleges = useMemo(() => {
    return colleges.filter(
      (college) =>
        (college.title || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
        (college.location || "").toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [colleges, searchQuery]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery]);

  const totalPages = Math.ceil(filteredColleges.length / itemsPerPage) || 1;
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedColleges = filteredColleges.slice(startIndex, startIndex + itemsPerPage);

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
            {toast.type === "error" ? <AlertCircle size={20} /> : <CheckCircle size={20} />}
            <span>{toast.message}</span>
            <button onClick={() => setToast(null)} className="ml-2 hover:opacity-80">
              <X size={16} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top Search & Add Bar */}
      <div className="mb-4 flex flex-wrap gap-4 items-center justify-between">
        <div className="relative flex-grow max-w-md flex items-center gap-3">
          <RefreshingIndicator refreshing={refreshing} />
          <div className="relative w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Search by college name or location..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-200 focus:border-indigo-500 outline-none text-sm"
            />
          </div>
        </div>
        <button
          onClick={handleAdd}
          className="bg-green-500 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-green-600 font-medium text-sm transition shadow-sm"
        >
          <Plus size={18} /> Add College
        </button>
      </div>

      {/* Loader */}
      {loading && filteredColleges.length === 0 && (
        <CardGridSkeleton count={6} />
      )}

      {/* Cards Grid */}
      {!loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {paginatedColleges.map((college) => (
            <div key={college._id} className="bg-white p-5 rounded-2xl shadow-sm border flex flex-col justify-between hover:shadow-md transition-shadow">
              <div>
                <div className="flex justify-between items-start mb-2">
                  <h3 className="text-lg font-bold text-slate-800 line-clamp-1">{college.title}</h3>
                  <span className="text-xs font-semibold px-2 py-0.5 bg-indigo-50 text-indigo-600 rounded-md">
                    {college.plan || "Elite"}
                  </span>
                </div>
                <p className="text-sm text-slate-500 mb-4">{college.location}</p>
                {college.total_fee && (
                  <p className="text-xs text-slate-600">
                    <span className="font-semibold">Fee:</span> {college.total_fee}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between mt-5 pt-3 border-t">
                <button
                  onClick={() => handleEdit(college)}
                  className="bg-indigo-600 text-white px-3 py-1.5 rounded-lg flex items-center gap-1.5 text-xs font-semibold hover:bg-indigo-700 transition"
                >
                  <Edit3 size={14} /> Edit Data
                </button>
                <button
                  onClick={() => handleDelete(college)}
                  className="bg-red-50 text-red-600 px-3 py-1.5 rounded-lg flex items-center gap-1.5 text-xs font-semibold hover:bg-red-100 transition"
                >
                  <Trash2 size={14} /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!loading && filteredColleges.length === 0 && (
        <div className="bg-white p-12 rounded-2xl border text-center text-slate-500">
          <p className="text-base font-medium">No colleges found.</p>
        </div>
      )}

      {/* Pagination Controls */}
      {!loading && filteredColleges.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-4 mt-6 pt-4 bg-white p-4 rounded-xl border shadow-sm">
          <p className="text-xs text-slate-500">
            Showing <span className="font-semibold text-slate-700">{startIndex + 1}</span> to{" "}
            <span className="font-semibold text-slate-700">
              {Math.min(startIndex + itemsPerPage, filteredColleges.length)}
            </span>{" "}
            of <span className="font-semibold text-slate-700">{filteredColleges.length}</span> colleges
          </p>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition"
            >
              Previous
            </button>

            <div className="flex items-center gap-1">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                <button
                  key={pageNum}
                  onClick={() => setCurrentPage(pageNum)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition ${
                    currentPage === pageNum
                      ? "bg-indigo-600 text-white shadow"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {pageNum}
                </button>
              ))}
            </div>

            <button
              onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Modals */}
      <AddDataSelectionModal
        isOpen={isSelectionModalOpen}
        onClose={handleCloseModals}
        onSelectFields={() => {
          setIsSelectionModalOpen(false);
          setIsCreating(true);
          setEditingData(newCollegeTemplate);
          setIsEditModalOpen(true);
        }}
        onSelectJson={() => {
          setIsSelectionModalOpen(false);
          setIsCreating(true);
          setIsJsonModalOpen(true);
        }}
      />

      <UploadJsonModal
        isOpen={isJsonModalOpen}
        onClose={handleCloseModals}
        onSave={handleSave}
        title="Add College via JSON"
      />

      {isEditModalOpen && (
        <EditDataModal
          isOpen={isEditModalOpen}
          onClose={handleCloseModals}
          data={editingData}
          onSave={handleSave}
          title={isCreating ? "Add College" : "Edit College"}
        />
      )}
    </div>
  );
}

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

const newInstituteTemplate = {
  title: "New Institute",
  instituteName: "New Institute",
  location: "City, State",
  rating: 4.5,
  reviewsCount: 15,
  successRate: "90%",
  toppers: "Top 10 All India Ranks",
  establishmentYear: "2024",
  type: "Private",
  description: "Institute description and details.",
  mainImageUrl: "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=500",
  logoImageUrl: "",
  membership: "Gold",
  overview: {},
  courses: [],
  modesOfLearning: ["Offline", "Online"],
  faculty: [],
  reviews: {},
  scholarships: [],
  enrolled_success_stories: [],
  videos: [],
  shortVideos: [],
  aspirenext_benefits: [],
  institute_benefits: [],
};

export default function Institutes() {
  const cacheKey = "academic-partners:institutes";
  const initialCache = getCache(cacheKey);
  const hasCache = !!initialCache;

  const [institutes, setInstitutes] = useState(() => initialCache || []);
  const [loading, setLoading] = useState(!hasCache);
  const [refreshing, setRefreshing] = useState(hasCache);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isSelectionModalOpen, setIsSelectionModalOpen] = useState(false);
  const [isJsonModalOpen, setIsJsonModalOpen] = useState(false);
  const [editingData, setEditingData] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [toast, setToast] = useState(null);

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  const showToast = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchInstitutes = async () => {
    const cached = getCache(cacheKey);
    if (!cached) setLoading(true);
    else setRefreshing(true);

    try {
      const res = await axiosConfig.get("/academic-partners/institutes");
      const dataList = Array.isArray(res.data) ? res.data : [];
      setCache(cacheKey, dataList);
      setInstitutes(dataList);
    } catch (err) {
      console.error("Error fetching institutes:", err);
      showToast("Failed to load institutes data.", "error");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchInstitutes();
  }, []);

  const handleEdit = (institute) => {
    setIsCreating(false);
    setEditingData(institute);
    setIsEditModalOpen(true);
  };

  const handleAdd = () => {
    setIsSelectionModalOpen(true);
  };

  const handleDelete = async (institute) => {
    const instName = institute.title || institute.instituteName || "this institute";
    if (window.confirm(`Are you sure you want to delete "${instName}"?`)) {
      try {
        await axiosConfig.delete(`/academic-partners/institutes/${institute._id}`);
        showToast("Institute deleted successfully!", "success");
        await fetchInstitutes();
      } catch (err) {
        console.error("Error deleting institute:", err);
        showToast("Failed to delete institute.", "error");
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
        await axiosConfig.post("/academic-partners/institutes", editedData);
        showToast("Institute created successfully!", "success");
      } else {
        await axiosConfig.put(`/academic-partners/institutes/${editedData._id}`, editedData);
        showToast("Institute updated successfully!", "success");
      }
      await fetchInstitutes();
      handleCloseModals();
    } catch (error) {
      console.error("Error saving institute:", error);
      showToast(error.response?.data?.message || "Failed to save institute details.", "error");
    }
  };

  const filteredInstitutes = useMemo(() => {
    return institutes.filter(
      (institute) =>
        (institute.title || institute.instituteName || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
        (institute.location && institute.location.toLowerCase().includes(searchQuery.toLowerCase()))
    );
  }, [institutes, searchQuery]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery]);

  const totalPages = Math.ceil(filteredInstitutes.length / itemsPerPage) || 1;
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedInstitutes = filteredInstitutes.slice(startIndex, startIndex + itemsPerPage);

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

      {/* Search & Add Bar */}
      <div className="mb-4 flex flex-wrap gap-4 items-center justify-between">
        <div className="relative flex-grow max-w-md flex items-center gap-3">
          <RefreshingIndicator refreshing={refreshing} />
          <div className="relative w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Search by institute name or location..."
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
          <Plus size={18} /> Add Institute
        </button>
      </div>

      {/* Loader */}
      {loading && filteredInstitutes.length === 0 && (
        <CardGridSkeleton count={6} />
      )}

      {/* Grid */}
      {!loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {paginatedInstitutes.map((institute) => (
            <div key={institute._id} className="bg-white p-5 rounded-2xl shadow-sm border flex flex-col justify-between hover:shadow-md transition-shadow">
              <div>
                <div className="flex justify-between items-start mb-2">
                  <h3 className="text-lg font-bold text-slate-800 line-clamp-1">{institute.title || institute.instituteName}</h3>
                  <span className="text-xs font-semibold px-2 py-0.5 bg-indigo-50 text-indigo-600 rounded-md">
                    {institute.type || "Private"}
                  </span>
                </div>
                <p className="text-sm text-slate-500 mb-4">{institute.location}</p>
                {institute.establishmentYear && (
                  <p className="text-xs text-slate-600">
                    <span className="font-semibold">Established:</span> {institute.establishmentYear}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between mt-5 pt-3 border-t">
                <button
                  onClick={() => handleEdit(institute)}
                  className="bg-indigo-600 text-white px-3 py-1.5 rounded-lg flex items-center gap-1.5 text-xs font-semibold hover:bg-indigo-700 transition"
                >
                  <Edit3 size={14} /> Edit Data
                </button>
                <button
                  onClick={() => handleDelete(institute)}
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
      {!loading && filteredInstitutes.length === 0 && (
        <div className="bg-white p-12 rounded-2xl border text-center text-slate-500">
          <p className="text-base font-medium">No institutes found.</p>
        </div>
      )}

      {/* Pagination Controls */}
      {!loading && filteredInstitutes.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-4 mt-6 pt-4 bg-white p-4 rounded-xl border shadow-sm">
          <p className="text-xs text-slate-500">
            Showing <span className="font-semibold text-slate-700">{startIndex + 1}</span> to{" "}
            <span className="font-semibold text-slate-700">
              {Math.min(startIndex + itemsPerPage, filteredInstitutes.length)}
            </span>{" "}
            of <span className="font-semibold text-slate-700">{filteredInstitutes.length}</span> institutes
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
          setEditingData(newInstituteTemplate);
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
        title="Add Institute via JSON"
      />

      {isEditModalOpen && (
        <EditDataModal
          isOpen={isEditModalOpen}
          onClose={handleCloseModals}
          data={editingData}
          onSave={handleSave}
          title={isCreating ? "Add Institute" : "Edit Institute"}
        />
      )}
    </div>
  );
}

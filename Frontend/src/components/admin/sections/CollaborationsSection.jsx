import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Filter, FileDown, Briefcase, Mail, Phone, Trash2 } from "lucide-react";
import Select from "react-select";
import confetti from "canvas-confetti";
import axios from "../../../axiosConfig";
import CollaborationCard from "./CollaborationCard";
import { getCache, setCache } from "../../../utils/apiCache";
import { CardGridSkeleton } from "../layout/SkeletonLoader";
import RefreshingIndicator from "../layout/RefreshingIndicator";

const CollaborationsSection = ({ onCollaborationsSeen }) => {
  const [filter, setFilter] = useState("All");
  const cacheKey = "collaborations:all";
  const initialCache = getCache(cacheKey);
  const hasCache = !!initialCache;

  const [collabs, setCollabs] = useState(() => initialCache || []);
  const [loading, setLoading] = useState(!hasCache);
  const [refreshing, setRefreshing] = useState(hasCache);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchCollabs = async () => {
      const cached = getCache(cacheKey);
      if (!cached) setLoading(true);
      else setRefreshing(true);

      try {
        const res = await axios.get("/collaborations");
        const dataList = res.data || [];
        setCache(cacheKey, dataList);
        setCollabs(dataList);
        if (onCollaborationsSeen) {
          onCollaborationsSeen();
        }
      } catch (err) {
        setError("Failed to fetch collaborations");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    };
    fetchCollabs();
  }, [onCollaborationsSeen]);

  const triggerCelebration = () => {
    const duration = 1.5 * 1000;
    const end = Date.now() + duration;
    (function frame() {
      confetti({
        particleCount: 6,
        startVelocity: 25,
        spread: 80,
        origin: { x: Math.random(), y: Math.random() - 0.2 },
        colors: ["#8b5cf6", "#7c3aed", "#a78bfa"],
      });
      if (Date.now() < end) requestAnimationFrame(frame);
    })();
  };

  const exportExcel = async () => {
    try {
      const res = await axios.get("/collaborations/export", {
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "collaborations.xlsx");
      document.body.appendChild(link);
      link.click();
    } catch (err) {
      alert("Failed to export collaborations");
    }
  };

  const handleDelete = async (c) => {
    if (
      window.confirm(
        `⚠️ Are you sure you want to delete collaboration with "${c.name}"?`
      )
    ) {
      try {
        await axios.delete(`/collaborations/${c._id}`);
        setCollabs(
          collabs.filter((collaboration) => collaboration._id !== c._id)
        );
        alert("❌ Collaboration removed successfully!");
      } catch (err) {
        alert("Failed to delete collaboration");
      }
    }
  };

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  const filtered =
    filter === "All"
      ? collabs
      : collabs.filter((c) =>
          c.collaborationType.toLowerCase().includes(filter.toLowerCase())
        );

  useEffect(() => {
    setCurrentPage(1);
  }, [filter]);

  const totalPages = Math.ceil(filtered.length / itemsPerPage) || 1;
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedCollabs = filtered.slice(startIndex, startIndex + itemsPerPage);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="space-y-6"
    >
      <div className="flex justify-between items-center flex-wrap gap-3">
        <div className="flex gap-3 items-center">
          <Filter className="text-indigo-600 w-5 h-5" />
          <Select
            value={{ value: filter, label: filter }}
            onChange={(selectedOption) =>
              setFilter(selectedOption ? selectedOption.value : "All")
            }
            options={[
              { value: "All", label: "All" },
              ...Array.from(
                new Set(collabs.map((c) => c.collaborationType).filter(Boolean))
              ).map((type) => ({
                value: type,
                label: type,
              })),
            ]}
            className="react-select-container"
            classNamePrefix="react-select"
            isSearchable
            placeholder="Filter by type"
            styles={{
              control: (baseStyles, state) => ({
                ...baseStyles,
                borderColor: "#e2e8f0", // slate-300
                borderRadius: "0.5rem", // rounded-lg
                minWidth: "200px",
                boxShadow: state.isFocused
                  ? "0 0 0 2px rgba(99, 102, 241, 0.2)"
                  : "none", // focus:ring-indigo-200
                "&:hover": {
                  borderColor: "#a5b4fc", // focus:border-indigo-500
                },
              }),
              singleValue: (baseStyles) => ({
                ...baseStyles,
                color: "#1e293b", // slate-800
              }),
              input: (baseStyles) => ({
                ...baseStyles,
                color: "#1e293b", // slate-800
              }),
              placeholder: (baseStyles) => ({
                ...baseStyles,
                color: "#64748b", // slate-500
              }),
              option: (baseStyles, state) => ({
                ...baseStyles,
                color: "#1e293b", // slate-800
                backgroundColor: state.isSelected
                  ? "#e0e7ff"
                  : state.isFocused
                  ? "#f1f5f9"
                  : "white", // indigo-100, slate-100
                "&:active": {
                  backgroundColor: "#c7d2fe", // indigo-200
                },
              }),
              menu: (baseStyles) => ({
                ...baseStyles,
                zIndex: 9999,
                borderRadius: "0.75rem", // rounded-xl
                boxShadow:
                  "0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)", // shadow-lg
                border: "1px solid #e2e8f0", // border-slate-200
              }),
              indicatorSeparator: () => ({ display: "none" }),
              dropdownIndicator: (baseStyles) => ({
              }),
            }}
          />
        </div>

        <button
          onClick={exportExcel}
          className="px-3 py-2 bg-indigo-600 text-white rounded-lg flex items-center gap-2 hover:bg-indigo-700 text-sm font-medium transition"
        >
          <FileDown className="w-4 h-4" /> Export Excel
        </button>
      </div>

      <AnimatePresence>
        {loading && filtered.length === 0 && (
          <div className="p-4">
            <CardGridSkeleton count={6} />
          </div>
        )}
        {error && !loading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="bg-red-100 rounded-2xl shadow-md border border-red-200 p-8 text-center text-red-500"
          >
            {error}
          </motion.div>
        )}
        {!loading && !error && filtered.length === 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="bg-white rounded-2xl shadow-md border p-8 text-center text-slate-500"
          >
            No collaboration requests found.
          </motion.div>
        )}

        {!loading && !error && filtered.length > 0 && (
          <div className="space-y-6">
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {paginatedCollabs.map((c, i) => (
                <CollaborationCard
                  key={c._id || i}
                  collaboration={c}
                  onDelete={handleDelete}
                  index={i}
                />
              ))}
            </div>

            {/* Pagination Controls */}
            <div className="flex flex-wrap items-center justify-between gap-4 bg-white p-4 rounded-xl border shadow-sm">
              <p className="text-xs text-slate-500">
                Showing <span className="font-semibold text-slate-700">{startIndex + 1}</span> to{" "}
                <span className="font-semibold text-slate-700">
                  {Math.min(startIndex + itemsPerPage, filtered.length)}
                </span>{" "}
                of <span className="font-semibold text-slate-700">{filtered.length}</span> collaborations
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
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default CollaborationsSection;

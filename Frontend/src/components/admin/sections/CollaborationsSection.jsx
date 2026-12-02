import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Filter, FileDown, Briefcase, Mail, Phone, Trash2 } from "lucide-react";
import Select from "react-select";
import axios from "../../../axiosConfig";
import CollaborationCard from "./CollaborationCard";
import { getCache, setCache } from "../../../utils/apiCache";
import { CardGridSkeleton } from "../layout/SkeletonLoader";

const CollaborationsSection = ({ onCollaborationsSeen }) => {
  const [filter, setFilter] = useState("All");
  const cacheKey = "collaborations:all";
  const initialCache = getCache(cacheKey);
  const hasCache = !!initialCache;

  const [collabs, setCollabs] = useState(() => initialCache || []);
  const [loading, setLoading] = useState(!hasCache);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchCollabs = async () => {
      const cached = getCache(cacheKey);
      if (!cached) setLoading(true);

      try {
        const res = await axios.get("/collaborations");
        const dataList = res.data || [];
        setCache(cacheKey, dataList);
        setCollabs(dataList);
        if (onCollaborationsSeen) {
          onCollaborationsSeen();
        }
      } catch {
        setError("Failed to fetch collaborations");
      } finally {
        setLoading(false);
      }
    };
    fetchCollabs();
  }, [onCollaborationsSeen]);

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
      link.remove();
      setTimeout(() => window.URL.revokeObjectURL(url), 1000);
    } catch {
      alert("Failed to export collaborations");
    }
  };

  const handleDelete = async (c) => {
    if (
      window.confirm(
        `⚠️ Are you sure you want to delete collaboration with "${c.name || c.partnerName || "Partner"}"?`
      )
    ) {
      try {
        await axios.delete(`/collaborations/${c._id}`);
        setCollabs((prev) => {
          const next = prev.filter((collaboration) => collaboration._id !== c._id);
          setCache(cacheKey, next);
          return next;
        });
        alert("❌ Collaboration removed successfully!");
      } catch {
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
          String(c.collaborationType || c.type || "")
            .toLowerCase()
            .includes(filter.toLowerCase())
        );

  useEffect(() => {
    setCurrentPage(1);
  }, [filter]);

  const totalPages = Math.ceil(filtered.length / itemsPerPage) || 1;
  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedCollabs = filtered.slice(startIndex, startIndex + itemsPerPage);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="space-y-6"
    >
      {/* Hero Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#02122c] via-[#012356] to-[#003882] p-6 md:p-8 text-white shadow-xl shadow-blue-950/20">
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-80 h-80 rounded-full bg-blue-500/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 right-1/4 w-60 h-60 rounded-full bg-cyan-400/10 blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#018ffc] to-[#004bb0] flex items-center justify-center shadow-lg shadow-blue-500/30 shrink-0">
              <Briefcase className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
                Strategic Collaborations
              </h1>
              <p className="text-blue-200/90 text-sm mt-0.5">
                Review and manage organizational partnerships, corporate MOUs, and industry ties
              </p>
            </div>
          </div>
          <div className="hidden lg:block text-right">
            <span className="text-xs uppercase tracking-wider font-semibold text-blue-300/80">Corporate Network</span>
            <p className="text-sm font-medium text-white/90">UDYVEXA Technologies</p>
          </div>
        </div>
      </div>

      {/* Floating Filter & Action Toolbar */}
      <div className="bg-white/90 backdrop-blur-md rounded-2xl p-4 shadow-sm border border-slate-200/80 flex justify-between items-center flex-wrap gap-3">
        <div className="flex gap-3 items-center">
          <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center text-[#018ffc]">
            <Filter className="w-4 h-4" />
          </div>
          <Select
            value={{
              value: filter,
              label: filter === "All" ? "All Collaboration Types" : filter,
            }}
            onChange={(selectedOption) =>
              setFilter(selectedOption ? selectedOption.value : "All")
            }
            options={[
              { value: "All", label: "All Collaboration Types" },
              ...Array.from(
                new Set(
                  collabs
                    .map((c) => c.collaborationType || c.type)
                    .filter(Boolean)
                )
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
                borderColor: state.isFocused ? "#018ffc" : "#e2e8f0",
                borderRadius: "0.75rem",
                minWidth: "220px",
                boxShadow: state.isFocused
                  ? "0 0 0 3px rgba(1, 143, 252, 0.15)"
                  : "none",
                "&:hover": {
                  borderColor: "#018ffc",
                },
              }),
              singleValue: (baseStyles) => ({
                ...baseStyles,
                color: "#0f172a",
                fontWeight: 500,
                fontSize: "0.875rem",
              }),
              placeholder: (baseStyles) => ({
                ...baseStyles,
                color: "#64748b",
                fontSize: "0.875rem",
              }),
              option: (baseStyles, state) => ({
                ...baseStyles,
                color: state.isSelected ? "#ffffff" : "#1e293b",
                backgroundColor: state.isSelected
                  ? "#018ffc"
                  : state.isFocused
                  ? "#f0f9ff"
                  : "white",
                fontSize: "0.875rem",
                cursor: "pointer",
              }),
              menu: (baseStyles) => ({
                ...baseStyles,
                zIndex: 9999,
                borderRadius: "0.75rem",
                boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.1)",
                border: "1px solid #e2e8f0",
                overflow: "hidden",
              }),
              indicatorSeparator: () => ({ display: "none" }),
            }}
          />
        </div>

        <button
          onClick={exportExcel}
          className="px-4 py-2.5 bg-gradient-to-r from-[#018ffc] to-[#0066cc] text-white rounded-xl flex items-center gap-2 hover:shadow-lg hover:shadow-blue-500/25 text-sm font-semibold transition active:scale-95"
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
            <div className="flex flex-wrap items-center justify-between gap-4 bg-white/90 backdrop-blur-md px-6 py-4 rounded-2xl border border-slate-200/80 shadow-xs">
              <p className="text-xs text-slate-500">
                Showing <span className="font-semibold text-slate-800">{startIndex + 1}</span> to{" "}
                <span className="font-semibold text-slate-800">
                  {Math.min(startIndex + itemsPerPage, filtered.length)}
                </span>{" "}
                of <span className="font-semibold text-slate-800">{filtered.length}</span> collaborations
              </p>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                  className="px-3.5 py-1.5 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 disabled:cursor-not-allowed rounded-full transition"
                >
                  Previous
                </button>

                <div className="flex items-center gap-1">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                    <button
                      key={pageNum}
                      onClick={() => setCurrentPage(pageNum)}
                      className={`w-8 h-8 flex items-center justify-center text-xs font-bold rounded-full transition ${
                        currentPage === pageNum
                          ? "bg-[#018ffc] text-white shadow-md shadow-blue-500/30"
                          : "bg-slate-100/80 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      {pageNum}
                    </button>
                  ))}
                </div>

                <button
                  onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                  disabled={currentPage === totalPages}
                  className="px-3.5 py-1.5 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 disabled:cursor-not-allowed rounded-full transition"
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

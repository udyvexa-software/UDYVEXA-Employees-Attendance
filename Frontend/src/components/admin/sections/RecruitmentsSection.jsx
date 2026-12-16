import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Filter,
  FileDown,
  Mail,
  Phone,
  User,
  Briefcase,
  Check,
  X,
  Award,
  FileText,
  Trash2,
  AlertTriangle,
} from "lucide-react";
import confetti from "canvas-confetti";
import axios from "../../../axiosConfig";
import { supabase } from "../../../supabaseClient";
import RecruitmentCard from "./RecruitmentCard";
import RecruitmentAddModal from "./RecruitmentAddModal";
import RecruitmentDetailsModal from "./RecruitmentDetailsModal";
import { getCache, setCache } from "../../../utils/apiCache";
import { CardGridSkeleton } from "../layout/SkeletonLoader";
import RefreshingIndicator from "../layout/RefreshingIndicator";

const upsertRecruitment = (list, record) => {
  if (!record) return list;
  const recordId = String(record._id || record.id);
  const exists = list.some((item) => String(item._id || item.id) === recordId);
  if (exists) {
    return list.map((item) =>
      String(item._id || item.id) === recordId ? { ...item, ...record } : item
    );
  }
  return [record, ...list];
};

const removeRecruitment = (list, id) => {
  const targetId = String(id);
  return list.filter((item) => String(item._id || item.id) !== targetId);
};

const RecruitmentsSection = ({ token, onRecruitmentsSeen }) => {
  const [filter, setFilter] = useState("All");
  const cacheKey = "recruitments:all";
  const initialCache = getCache(cacheKey);
  const hasCache = !!initialCache;

  const authConfig = useMemo(
    () => (token ? { headers: { Authorization: `Bearer ${token}` } } : undefined),
    [token]
  );

  const [recruits, setRecruits] = useState(() => initialCache || []);
  const [loading, setLoading] = useState(!hasCache);
  const [refreshing, setRefreshing] = useState(hasCache);
  const [error, setError] = useState(null);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [selectedApplicant, setSelectedApplicant] = useState(null);
  const [editingApplicant, setEditingApplicant] = useState(null);
  const [applicantToDelete, setApplicantToDelete] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const activeSelectedApplicant = useMemo(() => {
    if (!selectedApplicant) return null;
    const targetId = String(selectedApplicant._id || selectedApplicant.id);
    return (
      recruits.find((r) => String(r._id || r.id) === targetId) ||
      selectedApplicant
    );
  }, [selectedApplicant, recruits]);

  const fetchRecruits = useCallback(
    async ({ silent = false } = {}) => {
      const cached = getCache(cacheKey);
      if (!silent) {
        if (!cached) setLoading(true);
        else setRefreshing(true);
      }

      try {
        const res = await axios.get("/recruitments", authConfig);
        const dataList = res.data?.data || [];
        setCache(cacheKey, dataList);
        setRecruits(dataList);
        setError(null);
        if (onRecruitmentsSeen) {
          onRecruitmentsSeen();
        }
      } catch {
        if (!silent) setError("Failed to fetch recruitments");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [authConfig, onRecruitmentsSeen]
  );

  const fetchRef = useRef(fetchRecruits);
  fetchRef.current = fetchRecruits;

  useEffect(() => {
    fetchRecruits();

    const channel = supabase.channel("recruitments-realtime", {
      config: { broadcast: { self: true } },
    });

    channel
      .on("broadcast", { event: "RECRUITMENT_EVENT" }, (payload) => {
        const data = payload.payload || payload || {};
        const { type, record, id } = data;
        setRecruits((prev) => {
          let updated = prev;
          if (type === "RECRUITMENT_DELETED" && id) {
            updated = removeRecruitment(prev, id);
          } else if (record) {
            updated = upsertRecruitment(prev, record);
          }
          setCache(cacheKey, updated);
          return updated;
        });
        if (type === "RECRUITMENT_DELETED" && id) {
          setSelectedApplicant((curr) =>
            curr && String(curr._id || curr.id) === String(id) ? null : curr
          );
        }
      })
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "recruitments",
        },
        () => {
          fetchRef.current?.({ silent: true });
        }
      )
      .subscribe();

    const handleFocus = () => fetchRef.current?.({ silent: true });
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        fetchRef.current?.({ silent: true });
      }
    };

    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      supabase.removeChannel(channel);
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [fetchRecruits]);

  const updateStatus = async (id, newStatus) => {
    try {
      await axios.put(
        `/recruitments/${id}/status`,
        { status: newStatus },
        authConfig
      );
      setRecruits((prev) => {
        const next = prev.map((r) =>
          String(r._id || r.id) === String(id) ? { ...r, status: newStatus } : r
        );
        setCache(cacheKey, next);
        return next;
      });
      if (newStatus === "Accepted" || newStatus === "Placed") triggerConfetti();
    } catch {
      alert("Failed to update status");
    }
  };

  const handleConfirmDelete = async () => {
    const targetId = applicantToDelete?._id || applicantToDelete?.id;
    if (!targetId || deletingId) return;

    setDeletingId(targetId);
    try {
      await axios.delete(`/recruitments/${targetId}`, authConfig);
      setRecruits((prev) => {
        const next = removeRecruitment(prev, targetId);
        setCache(cacheKey, next);
        return next;
      });
      setSelectedApplicant((curr) =>
        curr && String(curr._id || curr.id) === String(targetId) ? null : curr
      );
      setApplicantToDelete(null);
    } catch (err) {
      alert(err?.response?.data?.message || "Failed to delete recruitment");
    } finally {
      setDeletingId(null);
    }
  };

  const triggerConfetti = () => {
    const duration = 1.5 * 1000;
    const end = Date.now() + duration;
    (function frame() {
      confetti({
        particleCount: 8,
        startVelocity: 30,
        spread: 90,
        origin: { x: Math.random(), y: Math.random() - 0.2 },
        colors: ["#7c3aed", "#8b5cf6", "#a78bfa"],
      });
      if (Date.now() < end) requestAnimationFrame(frame);
    })();
  };

  const exportExcel = async () => {
    try {
      const res = await axios.get("/recruitments/export", {
        ...authConfig,
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "recruitments.xlsx");
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => window.URL.revokeObjectURL(url), 1000);
    } catch {
      alert("Failed to export recruitments");
    }
  };

  const viewResume = async (id) => {
    try {
      const res = await axios.get(`/recruitments/${id}`, authConfig);
      const rawData = res.data?.resumeData || "";
      const resumeName = res.data?.resumeName || "resume.pdf";
      if (!rawData) {
        alert("No resume file attached for this applicant.");
        return;
      }

      let mimeType = "application/pdf";
      let base64Str = rawData;
      const dataUriMatch = String(rawData).match(/^data:([^;]+);base64,(.*)$/s);
      if (dataUriMatch) {
        mimeType = dataUriMatch[1];
        base64Str = dataUriMatch[2];
      } else if (/\.docx$/i.test(resumeName)) {
        mimeType = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
      } else if (/\.doc$/i.test(resumeName)) {
        mimeType = "application/msword";
      }

      const byteCharacters = atob(base64Str);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], { type: mimeType });
      const fileURL = URL.createObjectURL(blob);

      if (mimeType === "application/pdf") {
        window.open(fileURL, "_blank", "noopener,noreferrer");
      } else {
        const a = document.createElement("a");
        a.href = fileURL;
        a.download = resumeName;
        document.body.appendChild(a);
        a.click();
        a.remove();
      }
      setTimeout(() => URL.revokeObjectURL(fileURL), 60000);
    } catch {
      alert("Failed to fetch resume");
    }
  };

  const filtered =
    filter === "All" ? recruits : recruits.filter((r) => r.status === filter);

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
              <User className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
                Recruitment & Talent Pipeline
              </h1>
              <p className="text-blue-200/90 text-sm mt-0.5">
                Manage candidate applications, status progressions, and resume portfolios
              </p>
            </div>
          </div>
          <div className="hidden lg:block text-right">
            <span className="text-xs uppercase tracking-wider font-semibold text-blue-300/80">Talent Acquisition</span>
            <p className="text-sm font-medium text-white/90">UDYVEXA Technologies</p>
          </div>
        </div>
      </div>

      {/* Floating Filter & Action Toolbar */}
      <div className="bg-white/90 backdrop-blur-md rounded-2xl p-4 shadow-sm border border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2.5 items-center">
          <RefreshingIndicator refreshing={refreshing} />
          <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center text-[#018ffc]">
            <Filter className="w-4 h-4" />
          </div>
          <select
            className="border border-slate-200 rounded-xl px-4 py-2 text-sm bg-white font-medium text-slate-700 focus:ring-2 focus:ring-[#018ffc]/20 focus:border-[#018ffc] outline-none transition-all shadow-xs"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="All">All Applicants ({recruits.length})</option>
            <option value="Pending">Pending</option>
            <option value="Accepted">Accepted</option>
            <option value="Rejected">Rejected</option>
            <option value="Placed">Placed</option>
          </select>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsAddOpen(true)}
            className="px-4 py-2.5 bg-white border border-blue-200 text-[#018ffc] font-semibold rounded-xl hover:bg-blue-50/50 shadow-xs transition active:scale-95 text-sm"
          >
            + Add Recruitment
          </button>
          <button
            onClick={exportExcel}
            className="px-4 py-2.5 bg-gradient-to-r from-[#018ffc] to-[#0066cc] text-white rounded-xl flex items-center gap-2 hover:shadow-lg hover:shadow-blue-500/25 text-sm font-semibold transition active:scale-95"
          >
            <FileDown className="w-4 h-4" /> Export Excel
          </button>
        </div>
      </div>

      <AnimatePresence>
        {loading && filtered.length === 0 && (
          <div className="p-4">
            <CardGridSkeleton count={6} />
          </div>
        )}
        {error && !loading && <p className="text-center text-red-500">{error}</p>}
        {!loading && !error && filtered.length === 0 && (
          <p className="text-center text-slate-500 mt-6">
            No recruitment data available.
          </p>
        )}
        {!loading && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
            {filtered.map((applicant, i) => (
              <RecruitmentCard
                key={applicant._id || applicant.id || `applicant-${i}`}
                applicant={applicant}
                onViewDetails={setSelectedApplicant}
                onUpdateStatus={updateStatus}
                onViewResume={viewResume}
                onEdit={setEditingApplicant}
                onDelete={setApplicantToDelete}
                isDeleting={
                  String(deletingId) === String(applicant._id || applicant.id)
                }
                index={i}
              />
            ))}
          </div>
        )}
      </AnimatePresence>

      <RecruitmentDetailsModal
        applicant={activeSelectedApplicant}
        onClose={() => setSelectedApplicant(null)}
        onViewResume={viewResume}
        onUpdateStatus={updateStatus}
        onEdit={setEditingApplicant}
        onDelete={setApplicantToDelete}
        isDeleting={
          Boolean(
            activeSelectedApplicant &&
              String(deletingId) ===
                String(activeSelectedApplicant._id || activeSelectedApplicant.id)
          )
        }
      />

      <RecruitmentAddModal
        isOpen={isAddOpen || Boolean(editingApplicant)}
        initialApplicant={editingApplicant}
        token={token}
        onClose={() => {
          setIsAddOpen(false);
          setEditingApplicant(null);
        }}
        onCreated={(createdRecord) => {
          setIsAddOpen(false);
          setError(null);
          if (createdRecord) {
            setRecruits((prev) => {
              const updated = upsertRecruitment(prev, createdRecord);
              setCache(cacheKey, updated);
              return updated;
            });
          }
          fetchRecruits({ silent: true });
        }}
        onUpdated={(updatedRecord) => {
          setEditingApplicant(null);
          setError(null);
          if (updatedRecord) {
            setRecruits((prev) => {
              const updated = upsertRecruitment(prev, updatedRecord);
              setCache(cacheKey, updated);
              return updated;
            });
          }
          fetchRecruits({ silent: true });
        }}
      />

      {applicantToDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
          onClick={() => !deletingId && setApplicantToDelete(null)}
        >
          <div
            className="bg-white rounded-3xl shadow-2xl border border-slate-200 p-6 md:p-7 w-full max-w-md"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 mb-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-rose-50 border border-rose-100 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5 text-rose-600" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-800">
                    Delete Recruitment
                  </h2>
                  <p className="text-xs text-slate-500">
                    This permanently removes the record from the database.
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={!!deletingId}
                onClick={() => setApplicantToDelete(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-sm text-slate-600 mb-6">
              Are you sure you want to delete{" "}
              <span className="font-semibold text-slate-800">
                {applicantToDelete.fullName || "this applicant"}
              </span>
              {applicantToDelete.position ? (
                <>
                  {" "}
                  (
                  <span className="text-slate-700">
                    {applicantToDelete.position}
                  </span>
                  )
                </>
              ) : null}
              ? This action cannot be undone.
            </p>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                disabled={!!deletingId}
                onClick={() => setApplicantToDelete(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-sm font-semibold hover:bg-slate-200 transition disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!!deletingId}
                onClick={handleConfirmDelete}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-600 text-white text-sm font-semibold hover:bg-rose-700 transition disabled:opacity-60"
              >
                <Trash2 className="w-4 h-4" />
                {deletingId ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
};

export default RecruitmentsSection;

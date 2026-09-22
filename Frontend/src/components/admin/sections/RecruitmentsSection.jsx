import React, { useState, useEffect } from "react";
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
} from "lucide-react";
import confetti from "canvas-confetti";
import axios from "../../../axiosConfig";
import RecruitmentCard from "./RecruitmentCard";
import RecruitmentAddModal from "./RecruitmentAddModal";
import { getCache, setCache } from "../../../utils/apiCache";
import { CardGridSkeleton } from "../layout/SkeletonLoader";
import RefreshingIndicator from "../layout/RefreshingIndicator";

const RecruitmentsSection = ({ onRecruitmentsSeen }) => {
  const [filter, setFilter] = useState("All");
  const cacheKey = "recruitments:all";
  const initialCache = getCache(cacheKey);
  const hasCache = !!initialCache;

  const [recruits, setRecruits] = useState(() => initialCache || []);
  const [loading, setLoading] = useState(!hasCache);
  const [refreshing, setRefreshing] = useState(hasCache);
  const [error, setError] = useState(null);
  const [isAddOpen, setIsAddOpen] = useState(false);

  useEffect(() => {
    const fetchRecruits = async () => {
      const cached = getCache(cacheKey);
      if (!cached) setLoading(true);
      else setRefreshing(true);

      try {
        const res = await axios.get("/recruitments");
        const dataList = res.data?.data || [];
        setCache(cacheKey, dataList);
        setRecruits(dataList);
        if (onRecruitmentsSeen) {
          onRecruitmentsSeen();
        }
      } catch (err) {
        setError("Failed to fetch recruitments");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    };
    fetchRecruits();
  }, [onRecruitmentsSeen]);

  const updateStatus = async (id, newStatus) => {
    try {
      await axios.put(
        `/recruitments/${id}/status`,
        { status: newStatus }
      );
      setRecruits((prev) =>
        prev.map((r) => (r._id === id ? { ...r, status: newStatus } : r))
      );
      if (newStatus === "Accepted" || newStatus === "Placed") triggerConfetti();
    } catch (err) {
      alert("Failed to update status");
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
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "recruitments.xlsx");
      document.body.appendChild(link);
      link.click();
    } catch (err) {
      alert(err, "Failed to export recruitments");
    }
  };

  const viewResume = async (id) => {
    try {
      const res = await axios.get(`/recruitments/${id}`);
      const resumeData = res.data.resumeData;
      const byteCharacters = atob(resumeData);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], { type: "application/pdf" });
      const fileURL = URL.createObjectURL(blob);
      window.open(fileURL);
    } catch (err) {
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2 items-center">
          <RefreshingIndicator refreshing={refreshing} />
          <Filter className="text-indigo-600 w-5 h-5" />
          <select
            className="border rounded-lg px-3 py-2 text-sm bg-white focus:ring-2 focus:ring-indigo-200 focus:focus:border-indigo-500 outline-none transition-all"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option>All</option>
            <option>Pending</option>
            <option>Accepted</option>
            <option>Rejected</option>
            <option>Placed</option>
          </select>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsAddOpen(true)}
            className="px-3 py-2 bg-white border border-indigo-200 text-indigo-700 rounded-lg hover:bg-indigo-50"
          >
            Add Recruitment
          </button>
          <button
            onClick={exportExcel}
            className="px-3 py-2 bg-indigo-600 text-white rounded-lg flex items-center gap-2 hover:bg-indigo-700"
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
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((applicant, i) => (
              <RecruitmentCard
                key={applicant._id || applicant.id || `applicant-${i}`}
                applicant={applicant}
                onUpdateStatus={updateStatus}
                onViewResume={viewResume}
                index={i}
              />
            ))}
          </div>
        )}
      </AnimatePresence>

      <RecruitmentAddModal
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        onCreated={() => {
          setIsAddOpen(false);
          setLoading(true);
          setError(null);
          axios
            .get("/recruitments")
            .then((res) => setRecruits(res.data.data))
            .catch(() => setError("Failed to fetch recruitments"))
            .finally(() => setLoading(false));
        }}
      />
    </motion.div>
  );
};

export default RecruitmentsSection;

import { Clock, Check, X, Award } from "lucide-react";

export const RECRUITMENT_STATUS_CONFIG = {
  Pending: {
    style: "bg-amber-50 text-amber-700 border border-amber-200/70",
    headerStyle: "bg-amber-400/20 text-amber-100 border border-amber-300/30",
    icon: Clock,
  },
  Accepted: {
    style: "bg-emerald-50 text-emerald-700 border border-emerald-200/70",
    headerStyle: "bg-emerald-400/20 text-emerald-100 border border-emerald-300/30",
    icon: Check,
  },
  Rejected: {
    style: "bg-rose-50 text-rose-700 border border-rose-200/70",
    headerStyle: "bg-rose-400/20 text-rose-100 border border-rose-300/30",
    icon: X,
  },
  Placed: {
    style: "bg-blue-50 text-[#018ffc] border border-blue-200/70 font-semibold",
    headerStyle: "bg-sky-400/20 text-sky-100 border border-sky-300/30",
    icon: Award,
  },
};

export const formatRecruitmentDate = (value, { includeTime = false } = {}) => {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  if (includeTime) {
    return d.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }
  return d.toLocaleDateString("en-IN");
};

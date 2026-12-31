import { Clock, Check, X, Award } from "lucide-react";
import axios from "../../../axiosConfig";
import { getCache, setCache } from "../../../utils/apiCache";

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

export const upsertRecruitment = (list, record) => {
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

export const removeRecruitment = (list, id) => {
  const targetId = String(id);
  return list.filter((item) => String(item._id || item.id) !== targetId);
};

export const syncRecruitmentCaches = ({ record = null, deletedId = null } = {}) => {
  const allCached = getCache("recruitments:all");
  if (Array.isArray(allCached)) {
    const nextAll = deletedId
      ? removeRecruitment(allCached, deletedId)
      : record
      ? upsertRecruitment(allCached, record)
      : allCached;
    setCache("recruitments:all", nextAll);
  }

  const placedCached = getCache("recruitments:placed");
  if (Array.isArray(placedCached)) {
    let nextPlaced = placedCached;
    if (deletedId) {
      nextPlaced = removeRecruitment(placedCached, deletedId);
    } else if (record) {
      nextPlaced =
        record.status === "Placed"
          ? upsertRecruitment(placedCached, record)
          : removeRecruitment(placedCached, record._id || record.id);
    }
    setCache("recruitments:placed", nextPlaced);
  }
};

export const openApplicantResume = async (id, authConfig) => {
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
      mimeType =
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    } else if (/\.doc$/i.test(resumeName)) {
      mimeType = "application/msword";
    } else if (/\.png$/i.test(resumeName)) {
      mimeType = "image/png";
    } else if (/\.jpe?g$/i.test(resumeName)) {
      mimeType = "image/jpeg";
    } else if (/\.webp$/i.test(resumeName)) {
      mimeType = "image/webp";
    }

    const byteCharacters = atob(base64Str);
    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);
    const blob = new Blob([byteArray], { type: mimeType });
    const fileURL = URL.createObjectURL(blob);

    if (mimeType === "application/pdf" || mimeType.startsWith("image/")) {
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

export const exportRecruitmentsExcel = async (authConfig, status = "") => {
  try {
    const query = status && status !== "All" ? `?status=${encodeURIComponent(status)}` : "";
    const res = await axios.get(`/recruitments/export${query}`, {
      ...authConfig,
      responseType: "blob",
    });
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const link = document.createElement("a");
    link.href = url;
    const fileSlug =
      status && status !== "All"
        ? `recruitments_${status.toLowerCase()}.xlsx`
        : "recruitments.xlsx";
    link.setAttribute("download", fileSlug);
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => window.URL.revokeObjectURL(url), 1000);
  } catch {
    alert("Failed to export recruitments");
  }
};

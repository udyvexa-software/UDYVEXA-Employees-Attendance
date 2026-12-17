import React from "react";
import { motion } from "framer-motion";
import {
  Mail,
  Phone,
  User,
  Briefcase,
  Check,
  X,
  Award,
  FileText,
  Calendar,
  Clock,
  Users,
  Trash2,
  Pencil,
  Eye,
  BadgeCheck,
} from "lucide-react";
import {
  RECRUITMENT_STATUS_CONFIG,
  formatRecruitmentDate,
} from "./recruitmentUtils";

const RecruitmentCard = ({
  applicant,
  onViewDetails,
  onUpdateStatus,
  onViewResume,
  onEdit,
  onDelete,
  isDeleting = false,
  index,
}) => {
  const applicantId = applicant._id || applicant.id;
  const cardVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { delay: index * 0.05 },
    },
  };

  const currentStatus = applicant.status || "Pending";
  const statusMeta =
    RECRUITMENT_STATUS_CONFIG[currentStatus] || RECRUITMENT_STATUS_CONFIG.Pending;
  const StatusIcon = statusMeta.icon;
  const formattedDoj = formatRecruitmentDate(applicant.doj);

  const metaFields = [
    {
      label: "Mobile",
      value: applicant.mobile || "—",
      icon: Phone,
      iconColor: "text-emerald-500",
    },
    {
      label: "Experience",
      value: applicant.experience || "—",
      icon: Briefcase,
      iconColor: "text-orange-500",
    },
    {
      label: "Availability",
      value: applicant.availability || "—",
      icon: Clock,
      iconColor: "text-teal-500",
    },
    {
      label: "Gender",
      value: applicant.gender || "—",
      icon: Users,
      iconColor: "text-pink-500",
    },
    {
      label: "Date of Joining",
      value: formattedDoj,
      icon: Calendar,
      iconColor: "text-slate-400",
    },
    {
      label: "Resume",
      value: applicant.resumeName || "No file",
      icon: FileText,
      iconColor: "text-indigo-500",
    },
  ];

  const handleCardKeyDown = (e) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onViewDetails?.(applicant);
    }
  };

  return (
    <motion.div
      variants={cardVariants}
      initial="hidden"
      animate="visible"
      whileHover={{ y: -4 }}
      role="button"
      tabIndex={0}
      onClick={() => onViewDetails?.(applicant)}
      onKeyDown={handleCardKeyDown}
      aria-label={`View full details for ${applicant.fullName || "candidate"}`}
      className="bg-white rounded-3xl shadow-xs border border-slate-200/80 p-5 sm:p-6 flex flex-col justify-between h-full hover:shadow-xl hover:border-blue-300 transition-all duration-300 cursor-pointer text-left focus:outline-none focus:ring-2 focus:ring-[#018ffc]/30"
    >
      <div>
        {/* Row 1: Status & Action Toolbar */}
        <div className="flex items-center justify-between gap-2 pb-3 mb-3.5 border-b border-slate-100">
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            <div
              className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs rounded-full font-medium shrink-0 ${statusMeta.style}`}
            >
              <StatusIcon className="w-3 h-3" />
              {currentStatus}
            </div>
            {currentStatus === "Placed" && applicant.employeeId && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] rounded-full font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200/70 shrink-0">
                <BadgeCheck className="w-3 h-3" />
                {applicant.employeeId}
              </span>
            )}
          </div>

          <div
            className="flex items-center gap-1 shrink-0"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => onViewDetails?.(applicant)}
              className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-500 hover:bg-blue-50 hover:text-[#018ffc] transition-colors cursor-pointer"
              title="View Full Details"
              aria-label={`View full details for ${applicant.fullName || "applicant"}`}
            >
              <Eye className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onEdit?.(applicant)}
              disabled={isDeleting}
              className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-400 hover:bg-sky-50 hover:text-[#018ffc] transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              title="Update Details"
              aria-label={`Update details for ${applicant.fullName || "applicant"}`}
            >
              <Pencil className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onDelete?.(applicant)}
              disabled={isDeleting}
              className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              title="Delete Recruitment"
              aria-label={`Delete ${applicant.fullName || "applicant"}`}
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Row 2: Full-Width Candidate Identity */}
        <div className="flex items-start gap-3.5 mb-4">
          <div className="w-11 h-11 bg-gradient-to-br from-blue-50 to-sky-100 border border-blue-100 rounded-2xl flex items-center justify-center shrink-0 shadow-xs">
            <User className="text-[#018ffc] w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="font-bold text-base text-slate-800 tracking-tight break-words leading-snug">
              {applicant.fullName}
            </h3>
            <p className="text-xs font-semibold text-[#018ffc] mt-0.5 break-words">
              {applicant.position}
            </p>
          </div>
        </div>

        {/* Row 3: Structured Details Panel */}
        <div className="rounded-2xl bg-slate-50/80 border border-slate-100 p-3.5 mb-5">
          <div
            className="flex items-start gap-2 pb-2.5 mb-2.5 border-b border-slate-200/60 min-w-0"
            title="Email"
          >
            <Mail className="w-3.5 h-3.5 text-blue-500 shrink-0 mt-0.5" />
            {applicant.email ? (
              <a
                href={`mailto:${applicant.email}`}
                onClick={(e) => e.stopPropagation()}
                className="text-xs font-medium text-slate-700 hover:text-[#018ffc] break-all transition-colors"
              >
                {applicant.email}
              </a>
            ) : (
              <span className="text-xs font-medium text-slate-400">—</span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-x-3 gap-y-2.5 text-xs text-slate-600">
            {metaFields.map((field) => {
              const Icon = field.icon;
              return (
                <div
                  key={field.label}
                  className="flex items-center gap-2 min-w-0"
                  title={`${field.label}: ${field.value}`}
                >
                  <Icon className={`w-3.5 h-3.5 shrink-0 ${field.iconColor}`} />
                  <span className="font-medium text-slate-700 truncate">
                    {field.value}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Row 4: Footer Actions */}
      <div
        className="flex flex-col gap-2 pt-3 border-t border-slate-100 mt-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => onViewResume?.(applicantId)}
          className="w-full flex items-center justify-center gap-2 px-3 py-2.5 bg-gradient-to-r from-[#018ffc] to-[#0066cc] text-white rounded-xl hover:shadow-md hover:shadow-blue-500/25 transition-all text-xs font-semibold active:scale-95 cursor-pointer"
        >
          <FileText className="w-4 h-4" /> View Resume
        </button>
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => onUpdateStatus?.(applicantId, "Accepted")}
            className="w-full flex items-center justify-center gap-1 px-2.5 py-2 bg-emerald-50 text-emerald-700 rounded-xl hover:bg-emerald-100 text-xs font-semibold transition cursor-pointer"
            title="Accept"
          >
            <Check className="w-3.5 h-3.5 shrink-0" />
            <span>Accept</span>
          </button>
          <button
            type="button"
            onClick={() => onUpdateStatus?.(applicantId, "Rejected")}
            className="w-full flex items-center justify-center gap-1 px-2.5 py-2 bg-rose-50 text-rose-700 rounded-xl hover:bg-rose-100 text-xs font-semibold transition cursor-pointer"
            title="Reject"
          >
            <X className="w-3.5 h-3.5 shrink-0" />
            <span>Reject</span>
          </button>
          <button
            type="button"
            onClick={() => onUpdateStatus?.(applicantId, "Placed")}
            className="w-full flex items-center justify-center gap-1 px-2.5 py-2 bg-blue-50 text-[#018ffc] rounded-xl hover:bg-blue-100 text-xs font-semibold transition cursor-pointer"
            title="Mark as Placed"
          >
            <Award className="w-3.5 h-3.5 shrink-0" />
            <span>Placed</span>
          </button>
        </div>
      </div>
    </motion.div>
  );
};

export default RecruitmentCard;

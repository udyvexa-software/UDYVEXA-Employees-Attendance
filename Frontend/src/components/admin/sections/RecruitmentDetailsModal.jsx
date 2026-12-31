import React, { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  User,
  Mail,
  Phone,
  Briefcase,
  Clock,
  Users,
  Calendar,
  FileText,
  Check,
  Award,
  Pencil,
  Trash2,
  BadgeCheck,
  UserCheck,
  Building2,
} from "lucide-react";

import {
  RECRUITMENT_STATUS_CONFIG,
  formatRecruitmentDate,
} from "./recruitmentUtils";

const RecruitmentDetailsModal = ({
  applicant,
  onClose,
  onViewResume,
  onUpdateStatus,
  onEdit,
  onDelete,
  isDeleting = false,
}) => {
  useEffect(() => {
    if (!applicant) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !isDeleting) {
        onClose?.();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [applicant, isDeleting, onClose]);

  const applicantId = applicant?._id || applicant?.id;
  const currentStatus = applicant?.status || "Pending";
  const statusMeta =
    RECRUITMENT_STATUS_CONFIG[currentStatus] || RECRUITMENT_STATUS_CONFIG.Pending;
  const StatusIcon = statusMeta.icon;

  const detailItems = applicant
    ? [
        {
          label: "Employee ID",
          value: applicant.employeeId || "Not Assigned",
          icon: BadgeCheck,
          iconColor: "text-indigo-600 bg-indigo-50",
        },
        {
          label: "Onboarding Status",
          value: applicant.isOnboarded ? "Account Active" : "Pending Onboarding",
          icon: UserCheck,
          iconColor: applicant.isOnboarded
            ? "text-emerald-600 bg-emerald-50"
            : "text-amber-600 bg-amber-50",
        },
        {
          label: "Email Address",
          value: applicant.email || "—",
          href: applicant.email ? `mailto:${applicant.email}` : null,
          icon: Mail,
          iconColor: "text-blue-600 bg-blue-50",
          fullWidth: true,
          breakAll: true,
        },
        ...(applicant.accountEmail &&
        applicant.accountEmail.toLowerCase() !== String(applicant.email || "").toLowerCase()
          ? [
              {
                label: "Corporate Email",
                value: applicant.accountEmail,
                href: `mailto:${applicant.accountEmail}`,
                icon: Mail,
                iconColor: "text-[#018ffc] bg-sky-50",
                fullWidth: true,
                breakAll: true,
              },
            ]
          : []),
        {
          label: "Mobile Number",
          value: applicant.mobile || "—",
          href: applicant.mobile ? `tel:${applicant.mobile}` : null,
          icon: Phone,
          iconColor: "text-emerald-600 bg-emerald-50",
        },
        {
          label: "Position Applied",
          value: applicant.position || "—",
          icon: Briefcase,
          iconColor: "text-sky-600 bg-sky-50",
        },
        {
          label: "Experience",
          value: applicant.experience || "—",
          icon: Briefcase,
          iconColor: "text-orange-600 bg-orange-50",
        },
        {
          label: "Availability",
          value: applicant.availability || "—",
          icon: Clock,
          iconColor: "text-teal-600 bg-teal-50",
        },
        {
          label: "Gender",
          value: applicant.gender || "—",
          icon: Users,
          iconColor: "text-pink-600 bg-pink-50",
        },
        {
          label: "Date of Joining",
          value: formatRecruitmentDate(applicant.doj),
          icon: Calendar,
          iconColor: "text-indigo-600 bg-indigo-50",
        },
        {
          label: "Resume File",
          value: applicant.resumeName || "No file attached",
          icon: FileText,
          iconColor: "text-slate-600 bg-slate-100",
          fullWidth: true,
        },
        ...(applicant.isOnboarded &&
        (applicant.accountRole ||
          applicant.accountDepartment ||
          applicant.accountDesignation)
          ? [
              {
                label: "Account Profile",
                value: [
                  applicant.accountRole,
                  applicant.accountDepartment,
                  applicant.accountDesignation,
                ]
                  .filter(Boolean)
                  .join(" • "),
                icon: Building2,
                iconColor: "text-emerald-700 bg-emerald-50",
                fullWidth: true,
              },
            ]
          : []),
      ]
    : [];

  const statusActions = [
    {
      label: "Accept",
      status: "Accepted",
      icon: Check,
      style: "bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border-emerald-200/70",
      activeRing: "ring-2 ring-emerald-500/30 bg-emerald-100",
    },
    {
      label: "Reject",
      status: "Rejected",
      icon: X,
      style: "bg-rose-50 text-rose-700 hover:bg-rose-100 border-rose-200/70",
      activeRing: "ring-2 ring-rose-500/30 bg-rose-100",
    },
    {
      label: "Placed",
      status: "Placed",
      icon: Award,
      style: "bg-blue-50 text-[#018ffc] hover:bg-blue-100 border-blue-200/70",
      activeRing: "ring-2 ring-[#018ffc]/30 bg-blue-100",
    },
  ];

  return (
    <AnimatePresence>
      {applicant && (
        <motion.div
          key="recruitment-details-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
          onClick={() => {
            if (!isDeleting) onClose?.();
          }}
        >
          <motion.div
            key="recruitment-details-dialog"
            initial={{ opacity: 0, scale: 0.95, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ type: "spring", stiffness: 360, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl shadow-2xl border border-slate-200/80 w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh] my-auto"
            role="dialog"
            aria-modal="true"
            aria-labelledby="recruitment-details-title"
          >
            {/* Header */}
            <div className="relative overflow-hidden bg-gradient-to-r from-[#02122c] via-[#012356] to-[#003882] px-5 sm:px-6 py-5 text-white shrink-0">
              <div className="absolute right-0 top-0 bottom-0 w-56 bg-gradient-to-l from-[#018ffc]/20 to-transparent pointer-events-none" />
              <div className="relative z-10 flex items-start justify-between gap-4">
                <div className="flex items-start gap-3.5 min-w-0 flex-1">
                  <div className="w-12 h-12 rounded-2xl bg-[#018ffc]/25 border border-sky-300/30 flex items-center justify-center shrink-0">
                    <User className="w-6 h-6 text-sky-200" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${statusMeta.headerStyle}`}
                      >
                        <StatusIcon className="w-3 h-3" />
                        {currentStatus}
                      </span>
                    </div>
                    <h2
                      id="recruitment-details-title"
                      className="text-lg sm:text-xl font-bold tracking-tight text-white break-words"
                    >
                      {applicant.fullName || "Candidate"}
                    </h2>
                    <p className="text-xs sm:text-sm font-medium text-sky-200 mt-0.5 break-words">
                      {applicant.position || "Position not specified"}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  disabled={isDeleting}
                  aria-label="Close candidate details"
                  className="p-2 rounded-xl text-sky-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="p-5 sm:p-6 overflow-y-auto space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {detailItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.label}
                      className={`rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 flex items-start gap-3 ${
                        item.fullWidth ? "sm:col-span-2" : ""
                      }`}
                    >
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${item.iconColor}`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                          {item.label}
                        </p>
                        {item.href ? (
                          <a
                            href={item.href}
                            className={`text-sm font-semibold text-slate-800 hover:text-[#018ffc] transition-colors mt-0.5 block ${
                              item.breakAll ? "break-all" : "break-words"
                            }`}
                          >
                            {item.value}
                          </a>
                        ) : (
                          <p
                            className={`text-sm font-semibold text-slate-800 mt-0.5 ${
                              item.breakAll ? "break-all" : "break-words"
                            }`}
                          >
                            {item.value}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {(applicant.createdAt || applicant.updatedAt) && (
                <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-100 text-[11px] text-slate-500">
                  <span>
                    Added:{" "}
                    <strong className="text-slate-700">
                      {formatRecruitmentDate(applicant.createdAt, { includeTime: true })}
                    </strong>
                  </span>
                  <span>
                    Last Updated:{" "}
                    <strong className="text-slate-700">
                      {formatRecruitmentDate(applicant.updatedAt, { includeTime: true })}
                    </strong>
                  </span>
                </div>
              )}
            </div>

            {/* Footer Actions */}
            <div className="px-5 sm:px-6 py-4 border-t border-slate-100 bg-slate-50/60 space-y-3 shrink-0">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onViewResume?.(applicantId)}
                  disabled={!applicant.hasResume}
                  title={applicant.hasResume ? "View Resume" : "No resume attached"}
                  className="flex-1 min-w-[160px] flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-[#018ffc] to-[#0066cc] text-white rounded-xl hover:shadow-md hover:shadow-blue-500/25 transition-all text-xs sm:text-sm font-semibold cursor-pointer active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-none"
                >
                  <FileText className="w-4 h-4" />
                  <span>{applicant.hasResume ? "View Resume" : "No Resume"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose?.();
                    onEdit?.(applicant);
                  }}
                  disabled={isDeleting}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 hover:border-sky-300 hover:text-[#018ffc] hover:bg-sky-50/50 text-xs sm:text-sm font-semibold transition cursor-pointer disabled:opacity-50"
                >
                  <Pencil className="w-4 h-4" />
                  <span>Edit</span>
                </button>
                {onDelete && (
                  <button
                    type="button"
                    onClick={() => onDelete(applicant)}
                    disabled={isDeleting}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs sm:text-sm font-semibold transition cursor-pointer disabled:opacity-50"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Delete</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2">
                {statusActions.map((action) => {
                  const Icon = action.icon;
                  const isActive = currentStatus === action.status;
                  return (
                    <button
                      key={action.status}
                      type="button"
                      onClick={() => onUpdateStatus?.(applicantId, action.status)}
                      className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                        action.style
                      } ${isActive ? action.activeRing : ""}`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{action.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default RecruitmentDetailsModal;

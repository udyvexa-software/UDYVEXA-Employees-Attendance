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
} from "lucide-react";

const statusConfig = {
  Pending: {
    style: "bg-amber-50 text-amber-700 border border-amber-200/60",
    icon: Clock,
  },
  Accepted: {
    style: "bg-emerald-50 text-emerald-700 border border-emerald-200/60",
    icon: Check,
  },
  Rejected: {
    style: "bg-rose-50 text-rose-700 border border-rose-200/60",
    icon: X,
  },
  Placed: {
    style: "bg-blue-50 text-[#018ffc] border border-blue-200/60 font-semibold",
    icon: Award,
  },
};

const RecruitmentCard = ({
  applicant,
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
  const statusMeta = statusConfig[currentStatus] || statusConfig.Pending;
  const StatusIcon = statusMeta.icon;
  const formattedDoj = (() => {
    if (!applicant.doj) return "—";
    const d = new Date(applicant.doj);
    return isNaN(d.getTime()) ? applicant.doj : d.toLocaleDateString("en-IN");
  })();

  return (
    <motion.div
      variants={cardVariants}
      initial="hidden"
      animate="visible"
      whileHover={{ y: -4 }}
      className="bg-white rounded-3xl shadow-xs border border-slate-200/80 p-6 flex flex-col justify-between hover:shadow-xl hover:border-blue-300 transition-all duration-300"
    >
      <div>
        {/* Header */}
        <div className="flex items-start justify-between gap-2 mb-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-50 to-sky-100 border border-blue-100 rounded-2xl flex items-center justify-center shrink-0 shadow-xs">
              <User className="text-[#018ffc] w-6 h-6" />
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-base md:text-lg text-slate-800 tracking-tight truncate">
                {applicant.fullName}
              </h3>
              <p className="text-xs font-semibold text-[#018ffc] truncate">
                {applicant.position}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <div
              className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs rounded-full font-medium ${
                statusMeta.style
              }`}
            >
              <StatusIcon className="w-3 h-3" />
              {currentStatus}
            </div>
            <button
              type="button"
              onClick={() => onEdit?.(applicant)}
              disabled={isDeleting}
              className="p-2 rounded-xl text-slate-400 hover:bg-sky-50 hover:text-[#018ffc] transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              title="Update Details"
              aria-label={`Update details for ${applicant.fullName || "applicant"}`}
            >
              <Pencil className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onDelete?.(applicant)}
              disabled={isDeleting}
              className="p-2 rounded-xl text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              title="Delete Recruitment"
              aria-label={`Delete ${applicant.fullName || "applicant"}`}
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Details */}
        <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs text-slate-600 mb-5">
          <div className="flex items-center gap-2" title="Email">
            <Mail className="w-3.5 h-3.5 text-blue-500 shrink-0" />
            <a
              href={`mailto:${applicant.email}`}
              className="hover:text-[#018ffc] truncate font-medium text-slate-700"
            >
              {applicant.email}
            </a>
          </div>
          <div className="flex items-center gap-2" title="Mobile">
            <Phone className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
            <span className="font-medium text-slate-700">{applicant.mobile}</span>
          </div>
          <div
            className="flex items-center gap-2"
            title="Experience"
          >
            <Briefcase className="w-3.5 h-3.5 text-orange-500 shrink-0" />
            <span className="font-medium text-slate-700">{applicant.experience}</span>
          </div>
          <div
            className="flex items-center gap-2"
            title="Availability"
          >
            <Clock className="w-3.5 h-3.5 text-teal-500 shrink-0" />
            <span className="font-medium text-slate-700">{applicant.availability}</span>
          </div>
          <div className="flex items-center gap-2" title="Gender">
            <Users className="w-3.5 h-3.5 text-pink-500 shrink-0" />
            <span className="font-medium text-slate-700">{applicant.gender}</span>
          </div>
          <div
            className="flex items-center gap-2"
            title="Date of Joining"
          >
            <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="font-medium text-slate-700">{formattedDoj}</span>
          </div>
        </div>
      </div>

      {/* Footer Actions */}
      <div className="flex flex-col gap-2 pt-3 border-t border-slate-100">
        <button
          onClick={() => onViewResume(applicantId)}
          className="w-full flex items-center justify-center gap-2 px-3 py-2.5 bg-gradient-to-r from-[#018ffc] to-[#0066cc] text-white rounded-xl hover:shadow-md hover:shadow-blue-500/25 transition-all text-xs font-semibold active:scale-95"
        >
          <FileText className="w-4 h-4" /> View Resume
        </button>
        <div className="flex gap-2">
          <button
            onClick={() => onUpdateStatus(applicantId, "Accepted")}
            className="w-full flex items-center justify-center gap-1 px-3 py-2 bg-emerald-50 text-emerald-700 rounded-xl hover:bg-emerald-100 text-xs font-semibold transition"
            title="Accept"
          >
            <Check className="w-3.5 h-3.5" /> Accept
          </button>
          <button
            onClick={() => onUpdateStatus(applicantId, "Rejected")}
            className="w-full flex items-center justify-center gap-1 px-3 py-2 bg-rose-50 text-rose-700 rounded-xl hover:bg-rose-100 text-xs font-semibold transition"
            title="Reject"
          >
            <X className="w-3.5 h-3.5" /> Reject
          </button>
          <button
            onClick={() => onUpdateStatus(applicantId, "Placed")}
            className="w-full flex items-center justify-center gap-1 px-3 py-2 bg-blue-50 text-[#018ffc] rounded-xl hover:bg-blue-100 text-xs font-semibold transition"
            title="Mark as Placed"
          >
            <Award className="w-3.5 h-3.5" /> Placed
          </button>
        </div>
      </div>
    </motion.div>
  );
};

export default RecruitmentCard;

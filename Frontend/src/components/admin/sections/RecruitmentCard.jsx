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
} from "lucide-react";

const statusConfig = {
  Pending: {
    style: "bg-slate-100 text-slate-600",
    icon: Clock,
  },
  Accepted: {
    style: "bg-green-100 text-green-700",
    icon: Check,
  },
  Rejected: {
    style: "bg-red-100 text-red-700",
    icon: X,
  },
  Placed: {
    style: "bg-indigo-100 text-indigo-700",
    icon: Award,
  },
};

const RecruitmentCard = ({ applicant, onUpdateStatus, onViewResume, index }) => {
  const cardVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { delay: index * 0.05 },
    },
  };

  const currentStatus = applicant.status || "Pending";
  const StatusIcon = statusConfig[currentStatus].icon;

  return (
    <motion.div
      variants={cardVariants}
      initial="hidden"
      animate="visible"
      whileHover={{ y: -5 }}
      className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col justify-between hover:shadow-lg transition-shadow duration-300"
    >
      <div>
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center shrink-0">
              <User className="text-indigo-600 w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-lg text-slate-800">
                {applicant.fullName}
              </h3>
              <p className="text-sm text-purple-600 font-medium">
                {applicant.position}
              </p>
            </div>
          </div>
          <div
            className={`inline-flex items-center gap-2 px-3 py-1 text-xs rounded-full font-medium ${
              statusConfig[currentStatus].style
            }`}
          >
            <StatusIcon className="w-3 h-3" />
            {currentStatus}
          </div>
        </div>

        {/* Details */}
        <div className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm mb-5">
          <div className="flex items-center gap-2 text-slate-600" title="Email">
            <Mail className="w-4 h-4 text-blue-500 shrink-0" />
            <a
              href={`mailto:${applicant.email}`}
              className="hover:text-indigo-600 truncate font-medium"
            >
              {applicant.email}
            </a>
          </div>
          <div className="flex items-center gap-2 text-slate-600" title="Mobile">
            <Phone className="w-4 h-4 text-green-500 shrink-0" />
            <span className="font-medium">{applicant.mobile}</span>
          </div>
          <div
            className="flex items-center gap-2 text-slate-600"
            title="Experience"
          >
            <Briefcase className="w-4 h-4 text-orange-500 shrink-0" />
            <span className="font-medium">{applicant.experience}</span>
          </div>
          <div
            className="flex items-center gap-2 text-slate-600"
            title="Availability"
          >
            <Clock className="w-4 h-4 text-teal-500 shrink-0" />
            <span className="font-medium">{applicant.availability}</span>
          </div>
          <div className="flex items-center gap-2 text-slate-600" title="Gender">
            <Users className="w-4 h-4 text-pink-500 shrink-0" />
            <span className="font-medium">{applicant.gender}</span>
          </div>
          <div
            className="flex items-center gap-2 text-slate-600"
            title="Date of Birth"
          >
            <Calendar className="w-4 h-4 text-gray-500 shrink-0" />
            <span className="font-medium">{new Date(applicant.dob).toLocaleDateString()}</span>
          </div>
        </div>
      </div>

      {/* Footer Actions */}
      <div className="flex flex-col gap-2">
        <button
          onClick={() => onViewResume(applicant._id)}
          className="w-full flex items-center justify-center gap-2 px-3 py-2.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors text-sm font-semibold"
        >
          <FileText className="w-4 h-4" /> View Resume
        </button>
        <div className="flex gap-2">
          <button
            onClick={() => onUpdateStatus(applicant._id, "Accepted")}
            className="w-full flex items-center justify-center gap-1 px-3 py-2 bg-green-100 text-green-700 rounded-lg hover:bg-green-200 text-xs font-medium"
            title="Accept"
          >
            <Check className="w-4 h-4" />
          </button>
          <button
            onClick={() => onUpdateStatus(applicant._id, "Rejected")}
            className="w-full flex items-center justify-center gap-1 px-3 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 text-xs font-medium"
            title="Reject"
          >
            <X className="w-4 h-4" />
          </button>
          <button
            onClick={() => onUpdateStatus(applicant._id, "Placed")}
            className="w-full flex items-center justify-center gap-1 px-3 py-2 bg-purple-100 text-purple-700 rounded-lg hover:bg-purple-200 text-xs font-medium"
            title="Mark as Placed"
          >
            <Award className="w-4 h-4" />
          </button>
        </div>
      </div>
    </motion.div>
  );
};

export default RecruitmentCard;

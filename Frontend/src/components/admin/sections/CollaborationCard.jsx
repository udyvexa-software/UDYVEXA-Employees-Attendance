import React from "react";
import { motion } from "framer-motion";
import {
  Briefcase,
  Mail,
  Phone,
  Trash2,
  MapPin,
  Calendar,
  Globe,
  User,
} from "lucide-react";

const CollaborationCard = ({ collaboration, onDelete, index }) => {
  const cardVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { delay: index * 0.05 },
    },
  };

  return (
    <motion.div
      variants={cardVariants}
      initial="hidden"
      animate="visible"
      whileHover={{ y: -4, scale: 1.01 }}
      className="bg-white rounded-3xl shadow-xs border border-slate-200/80 p-6 flex flex-col justify-between hover:shadow-xl hover:border-blue-300 transition-all duration-300 group"
    >
      <div>
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-50 to-sky-100 border border-blue-100 rounded-2xl flex items-center justify-center shrink-0 shadow-xs">
              <User className="text-[#018ffc] w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-base md:text-lg text-slate-800 tracking-tight">
                {collaboration.name}
              </h3>
              <p className="text-xs font-semibold text-[#018ffc]">
                {collaboration.designation}
              </p>
            </div>
          </div>
          <button
            onClick={() => onDelete(collaboration)}
            className="p-2 rounded-xl text-slate-300 hover:bg-red-50 hover:text-red-500 transition-colors opacity-60 group-hover:opacity-100"
            title="Delete Collaboration"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>

        {/* Details Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2.5 text-xs text-slate-600 mb-5">
          <div className="flex items-center gap-2.5">
            <Mail className="w-3.5 h-3.5 text-blue-500 shrink-0" />
            <a
              href={`mailto:${collaboration.email}`}
              className="hover:text-[#018ffc] truncate font-medium text-slate-700"
            >
              {collaboration.email}
            </a>
          </div>
          <div className="flex items-center gap-2.5">
            <Phone className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
            <span className="font-medium text-slate-700">{collaboration.phone}</span>
          </div>
          {collaboration.address && (
            <div className="flex items-start gap-2.5 col-span-full">
              <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
              <span className="font-medium text-slate-700">{collaboration.address}</span>
            </div>
          )}
          {collaboration.website && (
            <div className="flex items-center gap-2.5 col-span-full">
              <Globe className="w-3.5 h-3.5 text-cyan-600 shrink-0" />
              <a
                href={collaboration.website}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#018ffc] truncate font-medium text-[#018ffc]"
              >
                {collaboration.website}
              </a>
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="mt-4 pt-3.5 border-t border-slate-100 flex flex-wrap justify-between items-center gap-2 text-xs text-slate-500">
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 text-[#018ffc] font-semibold text-[11px]">
          <Briefcase className="w-3 h-3 text-[#018ffc]" />
          <span>{collaboration.collaborationType}</span>
        </div>
        {collaboration.yearEstablished && (
          <div className="flex items-center gap-1 text-slate-400 text-[11px]">
            <span>Estd. {collaboration.yearEstablished}</span>
          </div>
        )}
        <div className="flex items-center gap-1 text-slate-400 text-[11px]">
          <Calendar className="w-3 h-3 text-slate-400" />
          <span>{new Date(collaboration.createdAt).toLocaleDateString()}</span>
        </div>
      </div>
    </motion.div>
  );
};

export default CollaborationCard;

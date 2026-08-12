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
      whileHover={{ y: -5, scale: 1.02 }}
      className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col justify-between hover:shadow-xl hover:border-indigo-300 transition-all duration-300 group"
    >
      <div>
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-indigo-100 rounded-xl flex items-center justify-center shrink-0">
              <User className="text-indigo-600 w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-lg text-slate-800">
                {collaboration.name}
              </h3>
              <p className="text-sm text-slate-500">
                {collaboration.designation}
              </p>
            </div>
          </div>
          <button
            onClick={() => onDelete(collaboration)}
            className="p-2 rounded-full text-slate-400 hover:bg-red-100 hover:text-red-500 transition-colors opacity-50 group-hover:opacity-100"
            title="Delete Collaboration"
          >
            <Trash2 className="w-5 h-5" />
          </button>
        </div>

        {/* Details Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3 text-sm mb-5">
          <div className="flex items-center gap-3 text-slate-700">
            <Mail className="w-4 h-4 text-blue-500 shrink-0" />
            <div>
              <span className="font-medium">Email:</span>{" "}
              <a
                href={`mailto:${collaboration.email}`}
                className="hover:text-indigo-600"
              >
                {collaboration.email}
              </a>
            </div>
          </div>
          <div className="flex items-center gap-3 text-slate-700">
            <Phone className="w-4 h-4 text-green-500 shrink-0" />
            <div>
              <span className="font-medium">Phone:</span>{" "}
              {collaboration.phone}
            </div>
          </div>
          {collaboration.address && (
            <div className="flex items-start gap-3 text-slate-700 col-span-full">
              <MapPin className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
              <div>
                <span className="font-medium">Address:</span>{" "}
                {collaboration.address}
              </div>
            </div>
          )}
          {collaboration.website && (
            <div className="flex items-center gap-3 text-slate-700 col-span-full">
              <Globe className="w-4 h-4 text-purple-500 shrink-0" />
              <div>
                <span className="font-medium">Website:</span>{" "}
                <a
                  href={collaboration.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-indigo-600 truncate"
                >
                  {collaboration.website}
                </a>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap justify-between items-center gap-y-2 text-xs text-slate-500">
        <div className="flex items-center gap-2">
          <Briefcase className="w-4 h-4 text-indigo-500" />
          <span className="font-medium text-slate-700">
            {collaboration.collaborationType}
          </span>
        </div>
        {collaboration.yearEstablished && (
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-gray-500" />
            <span className="font-medium text-slate-700">
              Estd. {collaboration.yearEstablished}
            </span>
          </div>
        )}
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-gray-500" />
          <span className="font-medium text-slate-700">
            Submitted: {new Date(collaboration.createdAt).toLocaleDateString()}
          </span>
        </div>
      </div>
    </motion.div>
  );
};

export default CollaborationCard;

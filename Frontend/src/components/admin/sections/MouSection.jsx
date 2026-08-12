import React from "react";
import { motion } from "framer-motion";
import { FilePlus2 } from "lucide-react";

const MouSection = () => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="bg-white rounded-2xl shadow-md border p-10 text-center"
    >
      <FilePlus2 className="w-12 h-12 text-indigo-600 mx-auto mb-4" />
      <h2 className="text-lg font-semibold text-slate-800 mb-2">MOU Uploads</h2>
      <p className="text-slate-600 mb-6">
        Manage and upload your Memorandum of Understanding documents.
      </p>
      <a href="https://www.aspirenext.in/admin/uploads">
        <button className="px-6 py-3 bg-indigo-600 text-white rounded-lg shadow-md hover:bg-indigo-700 transition">
          Go to MOU Uploads
        </button>
      </a>
    </motion.div>
  );
};

export default MouSection;

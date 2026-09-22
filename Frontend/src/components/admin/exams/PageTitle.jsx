import React from "react";
import { motion } from "framer-motion";

const headerFade = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
};

const PageTitle = ({ title, right }) => {
  return (
    <motion.div
      {...headerFade}
      transition={{ duration: 0.28 }}
      className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 w-full"
    >
      <div className="min-w-0">
        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-800 tracking-tight break-words">
          {title}
        </h2>
        <div className="text-xs sm:text-sm text-slate-500 mt-1">
          Manage tests, questions and student results
        </div>
      </div>
      {right ? <div className="w-full sm:w-auto shrink-0">{right}</div> : null}
    </motion.div>
  );
};

export default PageTitle;

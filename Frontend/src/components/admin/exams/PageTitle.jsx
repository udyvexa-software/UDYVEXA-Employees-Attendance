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
      className="mb-6 flex items-center justify-between"
    >
      <div>
        <h2 className="text-3xl font-extrabold text-slate-800 tracking-tight">
          {title}
        </h2>
        <div className="text-sm text-slate-500 mt-1">
          Manage tests, questions and student results
        </div>
      </div>
      {right || null}
    </motion.div>
  );
};

export default PageTitle;

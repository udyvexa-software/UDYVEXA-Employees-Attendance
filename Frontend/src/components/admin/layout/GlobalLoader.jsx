import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import LogoMark from "../../../assets/udyvexa-mark.png";

const GlobalLoader = ({ visible }) => {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="fixed inset-0 bg-slate-50/90 backdrop-blur-md flex flex-col items-center justify-center z-[9999] px-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
        >
          {/* Ambient Tech Halo */}
          <div className="relative flex items-center justify-center">
            <motion.div
              className="absolute w-44 h-44 rounded-full bg-sky-400/20 blur-2xl pointer-events-none"
              animate={{ scale: [0.92, 1.12, 0.92], opacity: [0.45, 0.85, 0.45] }}
              transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
            />

            {/* Outer Clockwise Precision Arc */}
            <motion.svg
              className="w-36 h-36 -rotate-90"
              viewBox="0 0 120 120"
              animate={{ rotate: 360 }}
              transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
            >
              <defs>
                <linearGradient id="udyvexaLoaderArc" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#018ffc" stopOpacity="1" />
                  <stop offset="60%" stopColor="#38bdf8" stopOpacity="0.65" />
                  <stop offset="100%" stopColor="#018ffc" stopOpacity="0" />
                </linearGradient>
              </defs>
              <circle
                cx="60"
                cy="60"
                r="54"
                fill="none"
                stroke="rgba(16, 43, 80, 0.08)"
                strokeWidth="2.5"
              />
              <circle
                cx="60"
                cy="60"
                r="54"
                fill="none"
                stroke="url(#udyvexaLoaderArc)"
                strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray="190 340"
              />
            </motion.svg>

            {/* Inner Counter-Rotating Dashed Ring */}
            <motion.div
              className="absolute w-28 h-28 rounded-full border border-dashed border-sky-400/50 pointer-events-none"
              animate={{ rotate: -360 }}
              transition={{ duration: 6, repeat: Infinity, ease: "linear" }}
            />

            {/* Dark Navy Emblem Pedestal with Diagonal Specular Shine */}
            <motion.div
              className="absolute w-22 h-22 rounded-3xl bg-gradient-to-br from-[#092344] via-[#102B50] to-[#0b3b75] border border-sky-300/30 shadow-2xl shadow-blue-950/30 flex items-center justify-center overflow-hidden"
              animate={{ scale: [1, 1.035, 1] }}
              transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
            >
              <img
                src={LogoMark}
                alt="UDYVEXA"
                className="w-12 h-12 object-contain relative z-10 drop-shadow-[0_0_12px_rgba(56,189,248,0.45)]"
              />

              {/* Diagonal Shine Sweep */}
              <motion.div
                className="absolute inset-y-[-40%] w-12 bg-gradient-to-r from-transparent via-white/40 to-transparent -skew-x-20 pointer-events-none z-20"
                initial={{ x: -110 }}
                animate={{ x: [-110, 140] }}
                transition={{
                  duration: 1.5,
                  repeat: Infinity,
                  repeatDelay: 0.6,
                  ease: "easeInOut",
                }}
              />
            </motion.div>
          </div>

          {/* Brand Identity & Shimmer Progress Track */}
          <motion.div
            className="mt-6 flex flex-col items-center text-center"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.12 }}
          >
            <h2 className="text-lg font-black tracking-[0.22em] text-[#102B50]">
              UDYVEXA
            </h2>
            <p className="text-[11px] font-semibold text-sky-600 tracking-wide mt-0.5">
              Software &amp; Digital Technologies
            </p>

            <div className="mt-4 w-48 h-1 rounded-full bg-slate-200/90 overflow-hidden relative">
              <motion.div
                className="absolute inset-y-0 w-20 rounded-full bg-gradient-to-r from-transparent via-[#018ffc] to-[#38bdf8]"
                animate={{ x: [-80, 200] }}
                transition={{
                  duration: 1.35,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
              />
            </div>

            <p className="text-xs font-medium text-slate-500 mt-3 tracking-wide">
              Loading your workspace...
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default GlobalLoader;

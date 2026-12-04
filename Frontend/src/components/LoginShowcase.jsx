import React from "react";
import { motion } from "framer-motion";
import { SHOWCASE_SCENES } from "./loginShowcase/showcaseScenes";

function CircuitBackdrop({ accentColor }) {
  return (
    <svg
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className="absolute inset-0 w-full h-full opacity-30 pointer-events-none"
    >
      <defs>
        <linearGradient id="pcbTraceLeft" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={accentColor} stopOpacity="0.65" />
          <stop offset="100%" stopColor={accentColor} stopOpacity="0" />
        </linearGradient>
        <linearGradient id="pcbTraceRight" x1="100%" y1="0%" x2="0%" y2="0%">
          <stop offset="0%" stopColor={accentColor} stopOpacity="0.65" />
          <stop offset="100%" stopColor={accentColor} stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Left-edge technical PCB traces */}
      <g stroke="url(#pcbTraceLeft)" strokeWidth="1.2" fill="none">
        <path d="M 0 190 H 120 L 175 245 H 270" />
        <path d="M 0 280 H 82 L 130 328 H 225" />
        <path d="M 0 510 H 140 L 195 455 H 295" />
        <path d="M 0 640 H 98 L 160 702 H 265" />
        <path d="M 0 730 H 165 L 218 677 H 310" />
      </g>
      <g fill={accentColor} opacity="0.65">
        <circle cx="270" cy="245" r="2.5" />
        <circle cx="225" cy="328" r="2" />
        <circle cx="295" cy="455" r="2.5" />
        <circle cx="265" cy="702" r="2" />
        <circle cx="310" cy="677" r="2.5" />
      </g>

      {/* Right-edge technical PCB traces */}
      <g stroke="url(#pcbTraceRight)" strokeWidth="1.2" fill="none">
        <path d="M 1440 195 H 1295 L 1240 250 H 1140" />
        <path d="M 1440 305 H 1345 L 1288 362 H 1185" />
        <path d="M 1440 535 H 1285 L 1228 478 H 1125" />
        <path d="M 1440 665 H 1330 L 1268 727 H 1155" />
      </g>
      <g fill={accentColor} opacity="0.65">
        <circle cx="1140" cy="250" r="2.5" />
        <circle cx="1185" cy="362" r="2" />
        <circle cx="1125" cy="478" r="2.5" />
        <circle cx="1155" cy="727" r="2" />
      </g>
    </svg>
  );
}

/**
 * Full-viewport animated dark atmospheric backdrop (circuit traces and aurora
 * ribbons) rendered behind the side-by-side layout.
 */
export default function LoginShowcase({ scene = SHOWCASE_SCENES[0] }) {
  const { palette } = scene;

  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 w-full h-full bg-gradient-to-br from-[#020817] via-[#04132e] to-[#071e46] overflow-hidden select-none pointer-events-none"
    >
      {/* Subtle Technical Grid Mask */}
      <div
        className="absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(56,189,248,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(56,189,248,0.12) 1px, transparent 1px)",
          backgroundSize: "52px 52px",
          maskImage:
            "radial-gradient(ellipse 75% 75% at 35% 50%, black 25%, transparent 100%)",
        }}
      />

      {/* Circuit Board Traces */}
      <CircuitBackdrop accentColor={palette.primary} />

      {/* Sweeping Diagonal Volumetric Aurora Ribbons */}
      <motion.div
        key={`aurora-1-${scene.id}`}
        initial={{ opacity: 0.4 }}
        animate={{
          opacity: [0.45, 0.8, 0.45],
          scale: [1, 1.08, 1],
          x: [0, 18, 0],
        }}
        transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        className={`absolute -top-28 -right-24 w-[660px] h-[380px] -rotate-26 rounded-full bg-gradient-to-r ${palette.auroraFrom} ${palette.auroraVia} ${palette.auroraTo} blur-[105px]`}
      />
      <motion.div
        key={`aurora-2-${scene.id}`}
        initial={{ opacity: 0.35 }}
        animate={{
          opacity: [0.38, 0.7, 0.38],
          scale: [1.06, 0.96, 1.06],
          x: [0, -14, 0],
        }}
        transition={{ duration: 9.5, repeat: Infinity, ease: "easeInOut" }}
        className={`absolute -bottom-32 -left-24 w-[620px] h-[340px] -rotate-26 rounded-full bg-gradient-to-r ${palette.auroraTo} ${palette.auroraVia} ${palette.auroraFrom} blur-[105px]`}
      />

      {/* Subtle Bottom-Right Star Sparkle Accent */}
      <motion.svg
        viewBox="0 0 36 36"
        className="hidden md:block absolute right-12 bottom-14 w-7 h-7 text-slate-300/35 z-10"
        animate={{ opacity: [0.25, 0.65, 0.25], scale: [0.92, 1.06, 0.92] }}
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
      >
        <path
          fill="currentColor"
          d="M18 0C18.8 11.2 24.8 17.2 36 18C24.8 18.8 18.8 24.8 18 36C17.2 24.8 11.2 18.8 0 18C11.2 17.2 17.2 11.2 18 0Z"
        />
      </motion.svg>
    </div>
  );
}

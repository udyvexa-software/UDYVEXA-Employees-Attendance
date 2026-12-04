import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import UdyvexaMark from "../../assets/udyvexa-mark.png";

/**
 * 3D-styled glowing glass orb surrounded by multi-axis luminous orbital rings
 * and floating micro-particles, reactive to scene transitions and authStage.
 */
export default function OrbitalCore({ scene, authStage }) {
  const { palette } = scene;
  const isSecured = authStage === "password" || authStage === "authenticating";
  const isError = authStage === "error";

  const ringColorA = isError
    ? "#fb7185"
    : isSecured
    ? "#fbbf24"
    : palette.primary;
  const ringColorB = isError ? "#f43f5e" : palette.secondary;
  const ringColorC = isError ? "#fda4af" : palette.tertiary;

  return (
    <div className="relative w-[320px] h-[320px] xl:w-[380px] xl:h-[380px] flex items-center justify-center select-none pointer-events-none">
      {/* Outer Volumetric Plasma Halo */}
      <motion.div
        key={`halo-${scene.id}`}
        initial={{ opacity: 0.35, scale: 0.9 }}
        animate={{
          opacity: [0.45, 0.78, 0.45],
          scale: [0.96, 1.06, 0.96],
        }}
        transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
        className="absolute inset-4 rounded-full blur-3xl"
        style={{
          background: `radial-gradient(circle, ${ringColorA}44 0%, ${ringColorB}22 50%, transparent 74%)`,
        }}
      />

      {/* Outer Precision Ring (rotates around exact container center) */}
      <motion.div
        className="absolute inset-0"
        animate={{ rotate: 360 }}
        transition={{ duration: 48, repeat: Infinity, ease: "linear" }}
      >
        <svg viewBox="0 0 360 360" className="w-full h-full overflow-visible" aria-hidden="true">
          <circle
            cx="180"
            cy="180"
            r="164"
            fill="none"
            stroke="rgba(186, 230, 253, 0.14)"
            strokeWidth="1"
            strokeDasharray="3 8"
          />
          <circle cx="344" cy="180" r="2.5" fill={ringColorA} opacity="0.85" />
          <circle cx="16" cy="180" r="2" fill={ringColorC} opacity="0.7" />
        </svg>
      </motion.div>

      {/* Primary Glowing Swept Orbit 1 */}
      <motion.div
        className="absolute inset-0"
        animate={{ rotate: 360 }}
        transition={{
          duration: authStage === "authenticating" ? 7 : 15,
          repeat: Infinity,
          ease: "linear",
        }}
      >
        <svg viewBox="0 0 360 360" className="w-full h-full overflow-visible" aria-hidden="true">
          <defs>
            <linearGradient id="coreOrbit1" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.95" />
              <stop offset="45%" stopColor={ringColorA} stopOpacity="0.85" />
              <stop offset="100%" stopColor={ringColorB} stopOpacity="0.15" />
            </linearGradient>
            <filter id="plasmaGlow1" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="3.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          <ellipse
            cx="180"
            cy="180"
            rx="150"
            ry="78"
            transform="rotate(-26 180 180)"
            fill="none"
            stroke="url(#coreOrbit1)"
            strokeWidth="4.5"
            filter="url(#plasmaGlow1)"
          />
          <ellipse
            cx="180"
            cy="180"
            rx="144"
            ry="72"
            transform="rotate(-22 180 180)"
            fill="none"
            stroke="rgba(255,255,255,0.45)"
            strokeWidth="1.2"
          />
          <circle cx="314" cy="115" r="4.5" fill="#e0f2fe" filter="url(#plasmaGlow1)" />
        </svg>
      </motion.div>

      {/* Counter-Rotating Plasma Orbit 2 */}
      <motion.div
        className="absolute inset-0"
        animate={{ rotate: -360 }}
        transition={{
          duration: authStage === "authenticating" ? 9 : 19,
          repeat: Infinity,
          ease: "linear",
        }}
      >
        <svg viewBox="0 0 360 360" className="w-full h-full overflow-visible" aria-hidden="true">
          <defs>
            <linearGradient id="coreOrbit2" x1="100%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={ringColorC} stopOpacity="0.95" />
              <stop offset="55%" stopColor={ringColorB} stopOpacity="0.65" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0.1" />
            </linearGradient>
            <filter id="plasmaGlow2" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="3.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          <ellipse
            cx="180"
            cy="180"
            rx="148"
            ry="74"
            transform="rotate(32 180 180)"
            fill="none"
            stroke="url(#coreOrbit2)"
            strokeWidth="3.8"
            filter="url(#plasmaGlow2)"
          />
          <ellipse
            cx="180"
            cy="180"
            rx="156"
            ry="82"
            transform="rotate(36 180 180)"
            fill="none"
            stroke="rgba(129, 140, 248, 0.35)"
            strokeWidth="1.4"
            strokeDasharray="18 10"
          />
          <circle cx="54" cy="108" r="4" fill={ringColorC} filter="url(#plasmaGlow2)" />
        </svg>
      </motion.div>

      {/* Tilted Equatorial Ribbon Orbit 3 */}
      <motion.div
        className="absolute inset-0"
        animate={{ rotate: 360 }}
        transition={{ duration: 26, repeat: Infinity, ease: "linear" }}
      >
        <svg viewBox="0 0 360 360" className="w-full h-full overflow-visible" aria-hidden="true">
          <defs>
            <linearGradient id="coreOrbit3" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.85" />
              <stop offset="50%" stopColor={ringColorA} stopOpacity="0.45" />
              <stop offset="100%" stopColor={ringColorB} stopOpacity="0.08" />
            </linearGradient>
          </defs>
          <ellipse
            cx="180"
            cy="180"
            rx="134"
            ry="54"
            transform="rotate(8 180 180)"
            fill="none"
            stroke="url(#coreOrbit3)"
            strokeWidth="2.8"
          />
          <circle cx="312" cy="198" r="3" fill="#ffffff" />
        </svg>
      </motion.div>

      {/* Central Translucent 3D Glass Sphere */}
      <motion.div
        animate={{ y: [0, -5, 0] }}
        transition={{ duration: 4.2, repeat: Infinity, ease: "easeInOut" }}
        className="relative z-10 w-44 h-44 xl:w-52 xl:h-52 rounded-full flex items-center justify-center overflow-hidden"
        style={{
          background:
            "radial-gradient(circle at 32% 28%, rgba(255,255,255,0.22) 0%, rgba(56,189,248,0.14) 30%, rgba(10,36,84,0.68) 72%, rgba(4,15,40,0.92) 100%)",
          boxShadow: `inset 0 0 28px rgba(186,230,253,0.35), inset -12px -16px 32px rgba(2,6,23,0.75), 0 0 55px ${ringColorA}48`,
          border: "1px solid rgba(186,230,253,0.38)",
        }}
      >
        {/* Top-Left Specular Glass Arc */}
        <div
          className="absolute top-3 left-5 w-24 h-12 rounded-full opacity-55 blur-[2px] -rotate-24 pointer-events-none"
          style={{
            background:
              "linear-gradient(180deg, rgba(255,255,255,0.75) 0%, rgba(255,255,255,0) 100%)",
          }}
        />

        {/* Inner Scene Pulse Ring */}
        <AnimatePresence mode="wait">
          <motion.div
            key={scene.id}
            initial={{ scale: 0.65, opacity: 0.9 }}
            animate={{ scale: 1.25, opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.85, ease: "easeOut" }}
            className="absolute inset-4 rounded-full border-2"
            style={{ borderColor: ringColorA }}
          />
        </AnimatePresence>

        {/* Floating UDYVEXA Mark */}
        <motion.img
          src={UdyvexaMark}
          alt="UDYVEXA Core Emblem"
          className="relative z-10 w-24 h-24 xl:w-28 xl:h-28 object-contain"
          style={{
            filter: `drop-shadow(0 0 22px ${ringColorA}aa)`,
          }}
          animate={{ scale: authStage === "authenticating" ? [1, 1.08, 1] : [1, 1.03, 1] }}
          transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
        />

        {/* Diagonal Specular Sweep */}
        <motion.div
          className="absolute inset-y-[-30%] w-16 bg-gradient-to-r from-transparent via-white/30 to-transparent -skew-x-20 z-20 pointer-events-none"
          initial={{ x: -160 }}
          animate={{ x: [-160, 220] }}
          transition={{
            duration: 1.8,
            repeat: Infinity,
            repeatDelay: 2.2,
            ease: "easeInOut",
          }}
        />

        {/* Bottom Rim Reflection */}
        <div
          className="absolute bottom-2 inset-x-8 h-6 rounded-full opacity-40 blur-[3px] pointer-events-none"
          style={{
            background: `linear-gradient(0deg, ${ringColorA}aa 0%, transparent 100%)`,
          }}
        />
      </motion.div>
    </div>
  );
}

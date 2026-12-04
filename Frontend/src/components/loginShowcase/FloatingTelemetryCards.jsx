import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Cloud, Lock, ShieldCheck, Activity } from "lucide-react";

function GlassCardShell({
  children,
  className = "",
  floatY = [-4, 4],
  floatDuration = 5,
  delay = 0,
}) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9, y: 12, filter: "blur(6px)" }}
      animate={{ opacity: 1, scale: 1, y: 0, filter: "blur(0px)" }}
      exit={{ opacity: 0, scale: 0.9, y: -10, filter: "blur(6px)" }}
      transition={{ duration: 0.42, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      <motion.div
        animate={{ y: floatY }}
        transition={{
          duration: floatDuration,
          repeat: Infinity,
          repeatType: "reverse",
          ease: "easeInOut",
        }}
        className="relative rounded-2xl bg-[#071a38]/55 backdrop-blur-xl border border-sky-200/20 shadow-[0_18px_45px_rgba(2,8,23,0.65)] overflow-hidden"
      >
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-sky-300/60 to-transparent" />
        {children}
      </motion.div>
    </motion.div>
  );
}

function buildSmoothSparklinePath(points, width, height, padding = 6) {
  if (!points.length) return { line: "", area: "", coords: [], lastX: 0, lastY: 0 };
  const min = Math.min(...points) - 8;
  const max = Math.max(...points) + 8;
  const span = Math.max(1, max - min);
  const innerW = width - padding * 2;
  const innerH = height - padding * 2;

  const coords = points.map((val, i) => {
    const x = padding + (i / Math.max(1, points.length - 1)) * innerW;
    const y = padding + innerH - ((val - min) / span) * innerH;
    return { x, y };
  });

  let d = `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;
  for (let i = 0; i < coords.length - 1; i += 1) {
    const curr = coords[i];
    const next = coords[i + 1];
    const midX = ((curr.x + next.x) / 2).toFixed(1);
    d += ` C ${midX} ${curr.y.toFixed(1)}, ${midX} ${next.y.toFixed(1)}, ${next.x.toFixed(1)} ${next.y.toFixed(1)}`;
  }

  const last = coords[coords.length - 1];
  const area = `${d} L ${last.x.toFixed(1)} ${height} L ${coords[0].x.toFixed(1)} ${height} Z`;
  return { line: d, area, coords, lastX: last.x, lastY: last.y };
}

function TopLeftGraphic({ card, palette }) {
  if (card.kind === "radial") {
    const radius = 26;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference * (1 - card.percent / 100);
    return (
      <div className="flex items-center justify-center py-1">
        <div className="relative w-20 h-20 flex items-center justify-center">
          <svg viewBox="0 0 68 68" className="w-full h-full -rotate-90">
            <circle
              cx="34"
              cy="34"
              r={radius}
              fill="none"
              stroke="rgba(255,255,255,0.12)"
              strokeWidth="5.5"
            />
            <motion.circle
              cx="34"
              cy="34"
              r={radius}
              fill="none"
              stroke={palette.primary}
              strokeWidth="5.5"
              strokeLinecap="round"
              strokeDasharray={circumference}
              initial={{ strokeDashoffset: circumference }}
              animate={{ strokeDashoffset: offset }}
              transition={{ duration: 1, ease: "easeOut" }}
            />
          </svg>
          <motion.span
            animate={{ scale: [0.85, 1.25, 0.85], opacity: [0.6, 1, 0.6] }}
            transition={{ duration: 2.2, repeat: Infinity }}
            className="w-3 h-3 rounded-full"
            style={{
              backgroundColor: palette.primary,
              boxShadow: `0 0 14px ${palette.primary}`,
            }}
          />
        </div>
      </div>
    );
  }

  if (card.kind === "bars") {
    return (
      <div className="flex items-end justify-between gap-2 h-20 px-1 py-1">
        {card.values.map((val, idx) => (
          <motion.div
            key={idx}
            initial={{ height: 0 }}
            animate={{ height: `${val}%` }}
            transition={{ duration: 0.65, delay: idx * 0.06, ease: "easeOut" }}
            className="flex-1 rounded-t-md"
            style={{
              background: `linear-gradient(180deg, ${palette.primary}, ${palette.secondary}88)`,
              boxShadow: `0 0 10px ${palette.primary}55`,
            }}
          />
        ))}
      </div>
    );
  }

  const { line, area, coords, lastX, lastY } = buildSmoothSparklinePath(
    card.points,
    170,
    72
  );
  const peakIdx = card.points.indexOf(Math.max(...card.points));
  const peak = coords[peakIdx] || { x: lastX, y: lastY };

  return (
    <svg viewBox="0 0 170 72" className="w-full h-[74px] overflow-visible">
      <defs>
        <linearGradient id="sparkAreaPure" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={palette.primary} stopOpacity="0.48" />
          <stop offset="100%" stopColor={palette.primary} stopOpacity="0.0" />
        </linearGradient>
      </defs>
      <motion.path
        d={area}
        fill="url(#sparkAreaPure)"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6 }}
      />
      <motion.path
        d={line}
        fill="none"
        stroke={palette.primary}
        strokeWidth="2.4"
        strokeLinecap="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 1.1, ease: "easeOut" }}
      />
      <circle cx={peak.x} cy={peak.y} r="3.4" fill="#ffffff" />
      <motion.circle
        cx={peak.x}
        cy={peak.y}
        r="7.5"
        fill={palette.primary}
        opacity="0.35"
        animate={{ scale: [0.8, 1.45, 0.8], opacity: [0.5, 0.12, 0.5] }}
        transition={{ duration: 2.2, repeat: Infinity }}
      />
    </svg>
  );
}

/**
 * Text-free floating glassmorphic graphic cards arranged symmetrically around
 * the centered orbital core, auto-transitioning with the active visual theme.
 */
export default function FloatingTelemetryCards({ scene, authStage }) {
  const { palette, topLeft, bottomRight } = scene;
  const isSecured = authStage === "password" || authStage === "authenticating";

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={scene.id}
        className="absolute inset-0 pointer-events-none"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.28 }}
      >
        {/* TOP-LEFT PURE ANIMATED CHART GRAPHIC */}
        <GlassCardShell
          delay={0.04}
          floatY={[-5, 5]}
          floatDuration={5.2}
          className="absolute left-1 xl:left-3 top-[8%] w-[184px] xl:w-[205px] z-20"
        >
          <div className="p-3.5">
            <TopLeftGraphic card={topLeft} palette={palette} />
          </div>
        </GlassCardShell>

        {/* TOP-RIGHT CLOUD SHIELD GRAPHIC BADGE */}
        <GlassCardShell
          delay={0.1}
          floatY={[5, -5]}
          floatDuration={4.6}
          className="absolute right-4 xl:right-8 top-[7%] w-[78px] z-20"
        >
          <div className="p-3.5 flex items-center justify-center">
            <div
              className="relative w-11 h-11 rounded-xl flex items-center justify-center border border-sky-300/35"
              style={{
                background: `linear-gradient(135deg, ${palette.primary}30, ${palette.secondary}22)`,
                boxShadow: `0 0 18px ${palette.primary}40`,
              }}
            >
              <ShieldCheck className="w-6 h-6 text-sky-200" />
              <Cloud className="w-3 h-3 text-white absolute bottom-2.5 opacity-90" />
            </div>
          </div>
        </GlassCardShell>

        {/* BOTTOM-LEFT SECURITY LOCK SHIELD GRAPHIC */}
        <GlassCardShell
          delay={0.14}
          floatY={[4, -5]}
          floatDuration={5.6}
          className="absolute left-5 xl:left-10 bottom-[8%] w-[78px] z-20"
        >
          <div className="p-3.5 flex items-center justify-center">
            <motion.div
              animate={{ scale: isSecured ? [1, 1.08, 1] : 1 }}
              transition={{ duration: 1.6, repeat: isSecured ? Infinity : 0 }}
              className={`w-11 h-11 rounded-xl flex items-center justify-center border transition-colors duration-300 ${
                isSecured
                  ? "border-amber-300/60 bg-amber-400/20 shadow-[0_0_20px_rgba(251,191,36,0.4)]"
                  : "border-sky-300/35 bg-sky-400/15 shadow-[0_0_16px_rgba(56,189,248,0.3)]"
              }`}
            >
              <Lock
                className={`w-5 h-5 ${
                  isSecured ? "text-amber-300" : "text-sky-200"
                }`}
              />
            </motion.div>
          </div>
        </GlassCardShell>

        {/* BOTTOM-RIGHT PULSE & SIGNAL BARS GRAPHIC */}
        <GlassCardShell
          delay={0.18}
          floatY={[-4, 5]}
          floatDuration={5.0}
          className="absolute right-1 xl:right-3 bottom-[9%] w-[184px] xl:w-[205px] z-20"
        >
          <div className="p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center border border-sky-300/30"
                style={{
                  background: `radial-gradient(circle, ${palette.primary}33, rgba(4,14,33,0.75))`,
                }}
              >
                <Activity className="w-5 h-5 text-sky-200 animate-pulse" />
              </div>

              <div className="flex items-center gap-1.5">
                <span
                  className="w-2 h-2 rounded-full animate-ping"
                  style={{ backgroundColor: palette.primary }}
                />
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: palette.tertiary }}
                />
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              {bottomRight.bars.map((ratio, idx) => (
                <div
                  key={idx}
                  className="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden"
                >
                  <motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: ratio }}
                    transition={{
                      duration: 0.7,
                      delay: 0.15 + idx * 0.06,
                      ease: "easeOut",
                    }}
                    style={{
                      transformOrigin: "left",
                      background: `linear-gradient(90deg, ${palette.primary}, ${palette.tertiary})`,
                    }}
                    className="h-full w-full rounded-full"
                  />
                </div>
              ))}
            </div>
          </div>
        </GlassCardShell>
      </motion.div>
    </AnimatePresence>
  );
}

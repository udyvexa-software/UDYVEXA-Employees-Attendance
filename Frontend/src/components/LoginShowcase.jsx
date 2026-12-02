import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Code2,
  Globe,
  Layers,
  Lock,
  MapPin,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Workflow,
  ArrowUpRight,
} from "lucide-react";
import UdyvexaMark from "../assets/udyvexa-mark.png";
import UdyvexaLogoWhite from "../assets/udyvexa-logo-white-text.png";

const STAGE_META = {
  idle: {
    label: "Gateway Ready",
    dot: "bg-emerald-400",
    pill: "border-emerald-400/30 bg-emerald-400/10 text-emerald-300",
  },
  email: {
    label: "Identity Lookup",
    dot: "bg-sky-400",
    pill: "border-sky-400/35 bg-sky-400/15 text-sky-200",
  },
  password: {
    label: "Encrypted Vault",
    dot: "bg-amber-400",
    pill: "border-amber-400/35 bg-amber-400/15 text-amber-200",
  },
  authenticating: {
    label: "Authenticating...",
    dot: "bg-cyan-400",
    pill: "border-cyan-400/40 bg-cyan-400/20 text-cyan-200",
  },
  error: {
    label: "Access Denied",
    dot: "bg-rose-400",
    pill: "border-rose-400/35 bg-rose-400/15 text-rose-200",
  },
};

const CAPABILITIES = [
  {
    id: "software",
    title: "Custom Software & Apps",
    tagline: "Enterprise Engineering",
    description:
      "Bespoke full-stack platforms, cloud APIs, and specialized internal software engineered to simplify complex business operations.",
    icon: Code2,
    accent: "from-[#018ffc] to-[#38bdf8]",
    badgeBg: "bg-sky-500/15 border-sky-400/30 text-sky-300",
    tags: ["Full-Stack Systems", "Cloud Architecture", "API Ecosystems"],
    codeSnippet: "const platform = deploy({ scale: 'elastic', tls: '1.3' });",
  },
  {
    id: "web",
    title: "Modern Web Development",
    tagline: "Digital Flagships",
    description:
      "High-performance, responsive web experiences designed with precision UI architecture for startups and growing enterprises.",
    icon: Globe,
    accent: "from-indigo-500 to-cyan-400",
    badgeBg: "bg-indigo-500/15 border-indigo-400/30 text-indigo-300",
    tags: ["Responsive Design", "High Performance", "Interactive UX"],
    codeSnippet: "renderExperience({ fps: 60, responsive: true, theme: 'pro' });",
  },
  {
    id: "automation",
    title: "Business & EdTech Automation",
    tagline: "Workflow Intelligence",
    description:
      "End-to-end digital automation suites tailored for businesses, educational institutions, and admission consultancies.",
    icon: Workflow,
    accent: "from-emerald-500 to-teal-300",
    badgeBg: "bg-emerald-500/15 border-emerald-400/30 text-emerald-300",
    tags: ["Process Automation", "Institution Portals", "Smart Pipelines"],
    codeSnippet: "automateWorkflow({ throughput: 'realtime', reliability: 0.999 });",
  },
  {
    id: "growth",
    title: "Digital Growth & SEO",
    tagline: "Brand Amplification",
    description:
      "Data-driven search visibility, digital footprint expansion, and conversion-focused marketing strategies that scale reach.",
    icon: TrendingUp,
    accent: "from-violet-500 to-sky-400",
    badgeBg: "bg-violet-500/15 border-violet-400/30 text-violet-300",
    tags: ["Technical SEO", "Audience Reach", "Growth Analytics"],
    codeSnippet: "optimizeReach({ indexing: 'priority', conversion: '+3.4x' });",
  },
];

const DELIVERY_PHASES = ["Discover", "Architect", "Engineer", "Scale"];

export default function LoginShowcase({ authStage = "idle" }) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [phaseIdx, setPhaseIdx] = useState(0);
  const stage = STAGE_META[authStage] || STAGE_META.idle;
  const isSecured = authStage === "password" || authStage === "authenticating";
  const activeCap = CAPABILITIES[activeIdx];
  const ActiveIcon = activeCap.icon;

  // Auto-cycle company capability spotlight
  useEffect(() => {
    const timer = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % CAPABILITIES.length);
    }, 4500);
    return () => clearInterval(timer);
  }, []);

  // Auto-step delivery lifecycle beam
  useEffect(() => {
    const phaseTimer = setInterval(() => {
      setPhaseIdx((prev) => (prev + 1) % DELIVERY_PHASES.length);
    }, 1800);
    return () => clearInterval(phaseTimer);
  }, []);

  return (
    <div className="relative w-full h-full min-h-screen bg-gradient-to-br from-[#020817] via-[#061530] to-[#0a2552] text-white overflow-hidden flex flex-col justify-between p-8 xl:p-12 select-none">
      {/* Perspective Technical Grid + Radial Dot Matrix */}
      <div
        className="absolute inset-0 opacity-25 pointer-events-none"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(56,189,248,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(56,189,248,0.12) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
          maskImage:
            "radial-gradient(ellipse 80% 70% at 60% 45%, black 35%, transparent 100%)",
        }}
      />

      {/* Ambient Volumetric Light Orbs */}
      <motion.div
        className="absolute -top-28 right-[-60px] w-[440px] h-[440px] rounded-full bg-[#018ffc]/20 blur-[110px] pointer-events-none"
        animate={{
          scale: [1, 1.18, 1],
          x: [0, -20, 0],
          opacity: [0.45, 0.75, 0.45],
        }}
        transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute -bottom-32 -left-16 w-[380px] h-[380px] rounded-full bg-indigo-500/20 blur-[110px] pointer-events-none"
        animate={{
          scale: [1.1, 0.92, 1.1],
          y: [0, -18, 0],
          opacity: [0.35, 0.65, 0.35],
        }}
        transition={{ duration: 9.5, repeat: Infinity, ease: "easeInOut" }}
      />

      {/* TOP BAR: Brand Wordmark + Location + Security Status Pill */}
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="relative z-10 flex items-center justify-between gap-4"
      >
        <div className="flex items-center gap-3 min-w-0">
          <img
            src={UdyvexaLogoWhite}
            alt="UDYVEXA"
            className="h-8 w-auto object-contain opacity-95"
          />
          <span className="hidden xl:inline-flex items-center gap-1.5 text-[11px] font-medium text-sky-200/75 bg-white/[0.05] border border-white/10 px-2.5 py-1 rounded-full">
            <MapPin className="w-3 h-3 text-[#38bdf8]" />
            Hyderabad, India
          </span>
        </div>

        <div
          className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-semibold transition-all duration-300 shrink-0 ${stage.pill}`}
        >
          <span className={`w-2 h-2 rounded-full animate-pulse ${stage.dot}`} />
          <span>{stage.label}</span>
        </div>
      </motion.div>

      {/* CENTERPIECE: Orbital Brand Constellation + Interactive Company Showcase */}
      <div className="relative z-10 my-auto py-6 space-y-5">
        {/* Main Glass Showcase Panel */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.08 }}
          className="rounded-3xl bg-white/[0.04] backdrop-blur-xl border border-white/12 p-6 shadow-[0_24px_80px_rgba(0,0,0,0.45)] relative overflow-hidden"
        >
          {/* Subtle Top Edge Light Accent */}
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-sky-400/50 to-transparent" />

          <div className="grid grid-cols-12 gap-5 items-center">
            {/* LEFT 5 COLS: 3D-Style Orbital Constellation Around UDYVEXA Mark */}
            <div className="col-span-5 flex flex-col items-center justify-center relative py-2">
              <div className="relative w-48 h-48 flex items-center justify-center">
                {/* Pulsing Core Glow */}
                <motion.div
                  className="absolute w-28 h-28 rounded-full bg-sky-400/25 blur-2xl pointer-events-none"
                  animate={{ scale: [0.9, 1.2, 0.9], opacity: [0.4, 0.85, 0.4] }}
                  transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
                />

                {/* Orbital SVG Rings */}
                <svg
                  viewBox="0 0 200 200"
                  className="absolute inset-0 w-full h-full overflow-visible pointer-events-none"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient id="orbitGrad1" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.85" />
                      <stop offset="100%" stopColor="#018ffc" stopOpacity="0.08" />
                    </linearGradient>
                    <linearGradient id="orbitGrad2" x1="100%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#818cf8" stopOpacity="0.75" />
                      <stop offset="100%" stopColor="#22d3ee" stopOpacity="0.08" />
                    </linearGradient>
                  </defs>

                  {/* Tilted Elliptical Orbit 1 */}
                  <motion.g
                    style={{ originX: "100px", originY: "100px" }}
                    animate={{ rotate: 360 }}
                    transition={{ duration: 18, repeat: Infinity, ease: "linear" }}
                  >
                    <ellipse
                      cx="100"
                      cy="100"
                      rx="88"
                      ry="44"
                      transform="rotate(-24 100 100)"
                      fill="none"
                      stroke="url(#orbitGrad1)"
                      strokeWidth="1.5"
                    />
                    <circle cx="178" cy="65" r="4" fill="#38bdf8" />
                  </motion.g>

                  {/* Tilted Elliptical Orbit 2 */}
                  <motion.g
                    style={{ originX: "100px", originY: "100px" }}
                    animate={{ rotate: -360 }}
                    transition={{ duration: 24, repeat: Infinity, ease: "linear" }}
                  >
                    <ellipse
                      cx="100"
                      cy="100"
                      rx="86"
                      ry="40"
                      transform="rotate(28 100 100)"
                      fill="none"
                      stroke="url(#orbitGrad2)"
                      strokeWidth="1.5"
                      strokeDasharray="6 6"
                    />
                    <circle cx="24" cy="60" r="3.5" fill="#818cf8" />
                  </motion.g>

                  {/* Outer Circular Precision Ring */}
                  <circle
                    cx="100"
                    cy="100"
                    r="92"
                    fill="none"
                    stroke="rgba(255,255,255,0.06)"
                    strokeWidth="1"
                  />
                </svg>

                {/* Central Shining Brand Emblem */}
                <motion.div
                  className={`relative z-10 w-22 h-22 rounded-3xl border flex items-center justify-center overflow-hidden shadow-2xl transition-colors duration-300 ${
                    isSecured
                      ? "bg-gradient-to-br from-[#0c2d5e] to-[#082047] border-amber-300/50 shadow-amber-500/20"
                      : "bg-gradient-to-br from-[#092344] via-[#102B50] to-[#0d3975] border-sky-300/35 shadow-sky-500/25"
                  }`}
                  animate={{ y: [0, -4, 0] }}
                  transition={{ duration: 3.6, repeat: Infinity, ease: "easeInOut" }}
                >
                  <img
                    src={UdyvexaMark}
                    alt="UDYVEXA Emblem"
                    className="w-12 h-12 object-contain relative z-10 drop-shadow-[0_0_14px_rgba(56,189,248,0.5)]"
                  />

                  {/* Diagonal Specular Glass Shine */}
                  <motion.div
                    className="absolute inset-y-[-40%] w-12 bg-gradient-to-r from-transparent via-white/40 to-transparent -skew-x-20 pointer-events-none z-20"
                    initial={{ x: -110 }}
                    animate={{ x: [-110, 140] }}
                    transition={{
                      duration: 1.5,
                      repeat: Infinity,
                      repeatDelay: 1.3,
                      ease: "easeInOut",
                    }}
                  />
                </motion.div>

                {/* Reactive Security Lock / Shield Micro-Badge */}
                <motion.div
                  animate={{ scale: isSecured ? 1.12 : 1 }}
                  className={`absolute bottom-7 right-7 z-20 w-8 h-8 rounded-xl border flex items-center justify-center shadow-lg ${
                    isSecured
                      ? "bg-amber-400 text-slate-950 border-amber-200"
                      : "bg-[#018ffc] text-white border-sky-200/50"
                  }`}
                >
                  {isSecured ? (
                    <Lock className="w-4 h-4" />
                  ) : (
                    <ShieldCheck className="w-4 h-4" />
                  )}
                </motion.div>
              </div>

              <div className="text-center mt-1">
                <p className="text-xs font-extrabold tracking-[0.2em] text-sky-300 uppercase">
                  Build • Innovate • Elevate
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Digital Engineering Studio
                </p>
              </div>
            </div>

            {/* RIGHT 7 COLS: Interactive Auto-Cycling Company Spotlight */}
            <div className="col-span-7 flex flex-col justify-between space-y-3.5">
              {/* Clickable Pillar Selector Pills */}
              <div className="grid grid-cols-4 gap-1.5 bg-[#040e21]/70 p-1.5 rounded-2xl border border-white/10">
                {CAPABILITIES.map((cap, idx) => {
                  const Icon = cap.icon;
                  const isActive = idx === activeIdx;
                  return (
                    <button
                      key={cap.id}
                      type="button"
                      onClick={() => setActiveIdx(idx)}
                      className={`relative px-2 py-2 rounded-xl flex flex-col items-center justify-center gap-1 text-[10px] font-bold transition-all cursor-pointer ${
                        isActive
                          ? "bg-gradient-to-br from-[#018ffc]/30 to-sky-400/15 text-white border border-sky-400/40 shadow-xs"
                          : "text-slate-400 hover:text-white hover:bg-white/[0.04]"
                      }`}
                    >
                      <Icon className={`w-3.5 h-3.5 ${isActive ? "text-sky-300" : ""}`} />
                      <span className="truncate w-full text-center">
                        {cap.title.split(" ")[0]}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Animated Morphing Capability Detail Card */}
              <div className="rounded-2xl bg-[#040e21]/80 border border-white/10 p-4 min-h-[178px] flex flex-col justify-between relative overflow-hidden">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeCap.id}
                    initial={{ opacity: 0, y: 10, filter: "blur(4px)" }}
                    animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                    exit={{ opacity: 0, y: -10, filter: "blur(4px)" }}
                    transition={{ duration: 0.28 }}
                    className="space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${activeCap.badgeBg}`}
                      >
                        <ActiveIcon className="w-3 h-3" />
                        {activeCap.tagline}
                      </span>
                      <ArrowUpRight className="w-4 h-4 text-sky-300/70" />
                    </div>

                    <div>
                      <h3 className="text-base font-extrabold text-white tracking-tight">
                        {activeCap.title}
                      </h3>
                      <p className="text-xs text-slate-300/90 leading-relaxed mt-1">
                        {activeCap.description}
                      </p>
                    </div>

                    {/* Mini Engineering Code Line */}
                    <div className="px-2.5 py-1.5 rounded-lg bg-white/[0.04] border border-white/10 font-mono text-[10px] text-sky-300/90 truncate">
                      {activeCap.codeSnippet}
                    </div>

                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {activeCap.tags.map((tag) => (
                        <span
                          key={tag}
                          className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-white/[0.06] text-slate-200 border border-white/10"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </motion.div>
                </AnimatePresence>

                {/* Auto-Cycle Progress Indicator */}
                <motion.div
                  key={`bar-${activeIdx}`}
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 4.5, ease: "linear" }}
                  style={{ transformOrigin: "left" }}
                  className={`absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r ${activeCap.accent}`}
                />
              </div>
            </div>
          </div>
        </motion.div>

        {/* BOTTOM BENTO ROW: Engineering Delivery Pipeline + Company Identity Card */}
        <div className="grid grid-cols-12 gap-4">
          {/* Animated 4-Stage Product Delivery Pipeline */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.22 }}
            className="col-span-7 rounded-2xl bg-white/[0.04] backdrop-blur-md border border-white/10 p-4 flex flex-col justify-between"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-[#38bdf8]" />
                Product Engineering Lifecycle
              </span>
              <span className="text-[10px] font-mono text-sky-300">
                AGILE STUDIO
              </span>
            </div>

            <div className="grid grid-cols-4 gap-2">
              {DELIVERY_PHASES.map((phase, idx) => {
                const isCurrent = idx === phaseIdx;
                return (
                  <div
                    key={phase}
                    className={`rounded-xl px-2.5 py-2 border text-center transition-all duration-300 ${
                      isCurrent
                        ? "bg-[#018ffc]/25 border-sky-400/50 text-white shadow-xs scale-[1.03]"
                        : "bg-[#040e21]/60 border-white/10 text-slate-400"
                    }`}
                  >
                    <p className="text-[9px] font-mono text-sky-300/80">
                      0{idx + 1}
                    </p>
                    <p className="text-[11px] font-bold mt-0.5">{phase}</p>
                  </div>
                );
              })}
            </div>
          </motion.div>

          {/* Company HQ & Focus Card */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.3 }}
            className="col-span-5 rounded-2xl bg-gradient-to-br from-sky-500/15 via-[#071a38] to-indigo-500/15 border border-sky-400/20 p-4 flex flex-col justify-between relative overflow-hidden"
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-sky-300 flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                About UDYVEXA
              </span>
              <span className="w-2 h-2 rounded-full bg-sky-400 animate-ping opacity-75" />
            </div>
            <div className="mt-2">
              <p className="text-xs font-extrabold text-white leading-snug">
                UDYVEXA Software &amp; Digital Technologies Pvt. Ltd.
              </p>
              <p className="text-[11px] text-slate-300/85 mt-1 leading-relaxed">
                Empowering startups, enterprises &amp; institutions from Financial District, Hyderabad.
              </p>
            </div>
          </motion.div>
        </div>
      </div>

      {/* BOTTOM HEADLINE: Company Mission */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: 0.35 }}
        className="relative z-10 space-y-2.5"
      >
        <h2 className="text-2xl xl:text-3xl font-black tracking-tight text-white leading-tight">
          Transforming Ideas into Scalable Digital Realities.
        </h2>
        <div className="flex flex-wrap items-center gap-2 text-xs text-sky-200/85">
          {[
            "Custom Software",
            "Web Platforms",
            "Business Automation",
            "EdTech Solutions",
            "Digital Growth",
          ].map((item) => (
            <span
              key={item}
              className="px-3 py-1 rounded-full bg-white/[0.06] border border-white/10 font-medium"
            >
              {item}
            </span>
          ))}
        </div>
      </motion.div>
    </div>
  );
}

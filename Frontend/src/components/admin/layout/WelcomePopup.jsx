import React, { useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, Quote, X } from "lucide-react";
import UdyvexaMark from "../../../assets/udyvexa-mark.png";

const DAILY_QUOTES = [
  {
    text: "Excellence is not a singular act, but a habit built through consistent daily execution.",
    author: "Aristotle",
  },
  {
    text: "Simplicity is the soul of efficiency. Build things that are clear, reliable, and purposeful.",
    author: "Austin Freeman",
  },
  {
    text: "Great teams don’t just ship code; they raise the standard of everyone around them.",
    author: "Engineering Principle",
  },
  {
    text: "Small, disciplined improvements every day create remarkable outcomes over time.",
    author: "Kaizen Philosophy",
  },
  {
    text: "Focus on clarity first; speed and scale naturally follow strong foundations.",
    author: "Software Craftsmanship",
  },
  {
    text: "Leadership is measured by how empowered and aligned your team feels today.",
    author: "Leadership Maxim",
  },
  {
    text: "Quality means doing it right even when no one is looking.",
    author: "Henry Ford",
  },
  {
    text: "Every complex problem becomes manageable when broken into clear, decisive steps.",
    author: "Problem Solving",
  },
  {
    text: "Consistency turns ambitious roadmaps into delivered realities.",
    author: "Product Execution",
  },
  {
    text: "Innovation begins when curiosity meets disciplined engineering.",
    author: "Tech Craft",
  },
  {
    text: "The best way to predict the future is to build it with precision today.",
    author: "Peter Drucker",
  },
  {
    text: "Clear communication and shared ownership are the strongest multipliers in any organization.",
    author: "Team Culture",
  },
  {
    text: "Progress favors teams that measure what matters and act with intent.",
    author: "Execution Mindset",
  },
  {
    text: "Mastery is built in the quiet details others overlook.",
    author: "Craftsmanship",
  },
  {
    text: "Stay calm under pressure, stay curious under uncertainty, and lead with clarity.",
    author: "Executive Principle",
  },
  {
    text: "Make each system cleaner, faster, and more resilient than you found it.",
    author: "Engineering Ethos",
  },
  {
    text: "Trust is earned through reliability—delivering on commitments day after day.",
    author: "Professional Standard",
  },
  {
    text: "Great organizations balance high standards with genuine care for their people.",
    author: "People Operations",
  },
  {
    text: "Momentum comes from starting clearly and finishing strong.",
    author: "Daily Focus",
  },
  {
    text: "Think long-term in architecture, and act decisively in execution.",
    author: "Systems Thinking",
  },
  {
    text: "True productivity is doing the right work well, not doing everything at once.",
    author: "Deep Work",
  },
  {
    text: "Continuous learning keeps both teams and technology ahead of the curve.",
    author: "Growth Mindset",
  },
  {
    text: "Precision in planning saves hours in execution.",
    author: "Delivery Principle",
  },
  {
    text: "Every challenge solved today becomes the capability your team relies on tomorrow.",
    author: "Resilience",
  },
  {
    text: "Design for clarity, build for scale, and operate with integrity.",
    author: "UDYVEXA Standard",
  },
  {
    text: "Strong culture is what happens when values guide everyday decisions.",
    author: "Workplace Culture",
  },
  {
    text: "Respect time—yours and your team’s—by keeping goals sharp and priorities clear.",
    author: "Operational Excellence",
  },
  {
    text: "Breakthroughs rarely happen overnight; they are the compound interest of daily focus.",
    author: "Compounding Effort",
  },
  {
    text: "Listen closely, decide thoughtfully, and empower people to do their best work.",
    author: "Modern Leadership",
  },
  {
    text: "Reliability is the quiet signature of great engineering.",
    author: "Systems Craft",
  },
  {
    text: "Lead today with purpose, build with pride, and elevate the whole team.",
    author: "Daily Mindset",
  },
];

function getTimeGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good Morning";
  if (hour < 17) return "Good Afternoon";
  return "Good Evening";
}

function getDailyQuote(date = new Date()) {
  const startOfYear = new Date(date.getFullYear(), 0, 0);
  const diff = date - startOfYear;
  const dayOfYear = Math.floor(diff / (1000 * 60 * 60 * 24));
  const index = (date.getFullYear() * 366 + dayOfYear) % DAILY_QUOTES.length;
  return DAILY_QUOTES[index];
}

const WelcomePopup = ({ show, onClose, role, adminName }) => {
  const isSupreme = role?.toLowerCase() === "supreme";
  const displayName =
    adminName || (isSupreme ? "Supreme Admin" : "Administrator");

  const { formattedDate, dailyQuote } = useMemo(() => {
    const now = new Date();
    return {
      formattedDate: new Intl.DateTimeFormat("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
        year: "numeric",
      }).format(now),
      dailyQuote: getDailyQuote(now),
    };
  }, []);

  useEffect(() => {
    if (!show) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape" || event.key === "Enter") {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [show, onClose]);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 bg-[#020817]/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="welcome-dialog-title"
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 340, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl overflow-hidden bg-white shadow-[0_24px_64px_rgba(2,8,23,0.38)] border border-slate-200/80 text-slate-800"
          >
            {/* Compact Navy Header */}
            <div className="relative bg-gradient-to-r from-[#020817] via-[#092344] to-[#0d356b] text-white px-5 py-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-white/10 border border-sky-300/25 flex items-center justify-center shrink-0">
                  <img
                    src={UdyvexaMark}
                    alt="UDYVEXA"
                    className="w-5 h-5 object-contain"
                  />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    <span className="text-[11px] font-semibold text-sky-200 tracking-wide">
                      {formattedDate}
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close welcome dialog"
                className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white flex items-center justify-center transition cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Simple Welcome & Daily Quote Body */}
            <div className="p-6 space-y-5">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#018ffc] mb-1">
                  {getTimeGreeting()}
                </p>
                <h2
                  id="welcome-dialog-title"
                  className="text-xl font-extrabold text-[#102B50] tracking-tight leading-snug"
                >
                  Welcome, {displayName}
                </h2>
              </div>

              {/* Daily Unique Motivation Quote */}
              <div className="rounded-xl bg-slate-50 border border-slate-200/80 border-l-4 border-l-[#018ffc] p-4 space-y-2">
                <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                  <Quote className="w-3.5 h-3.5 text-[#018ffc]" />
                  <span>Daily Thought</span>
                </div>
                <p className="text-sm text-slate-700 leading-relaxed font-medium">
                  “{dailyQuote.text}”
                </p>
                <p className="text-[11px] font-semibold text-slate-500 text-right">
                  — {dailyQuote.author}
                </p>
              </div>

              {/* Continue Button */}
              <button
                type="button"
                onClick={onClose}
                className="w-full py-2.5 px-4 bg-gradient-to-r from-[#092344] via-[#102B50] to-[#018ffc] hover:to-[#0077d6] text-white font-bold rounded-xl shadow-md shadow-blue-900/15 hover:shadow-lg active:scale-[0.99] transition-all text-sm cursor-pointer inline-flex items-center justify-center gap-2"
              >
                <span>Continue</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default WelcomePopup;

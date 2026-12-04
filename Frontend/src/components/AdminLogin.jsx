import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import axios from "../axiosConfig";
import {
  Mail,
  Lock,
  AlertCircle,
  Eye,
  EyeOff,
  ArrowRight,
  Loader2,
} from "lucide-react";
import UdyvexaMark from "../assets/udyvexa-mark.png";
import LoginShowcase from "./LoginShowcase";
import OrbitalStage from "./loginShowcase/OrbitalStage";
import { useShowcaseScene } from "./loginShowcase/showcaseScenes";
import CookieConsent from "../components/CookieConsent";
import useCookieConsent from "../hooks/useCookieConsent";

export default function AdminLogin({ onLogin }) {
  const { consentGiven, accept } = useCookieConsent();
  const scene = useShowcaseScene();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [focusedField, setFocusedField] = useState(null);

  const authStage = loading
    ? "authenticating"
    : error
    ? "error"
    : focusedField === "password"
    ? "password"
    : focusedField === "email"
    ? "email"
    : "idle";

  const submit = async (e) => {
    e.preventDefault();
    setError("");

    if (!consentGiven) {
      accept();
    }

    setLoading(true);
    try {
      const res = await axios.post("/auth/login", {
        email,
        password,
      });
      onLogin(res.data);
    } catch (err) {
      setError(err.response?.data?.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full relative flex flex-col justify-between bg-[#020817] text-white overflow-hidden">
      {/* FULL-SCREEN ANIMATED COSMIC BACKDROP */}
      <LoginShowcase scene={scene} />

      {/* TOP HEADER ROW: Company Logo/Name (Left) */}
      <motion.header
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="relative z-20 flex items-center justify-start px-5 sm:px-8 pt-5 sm:pt-6"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src={UdyvexaMark}
            alt="UDYVEXA"
            className="h-9 w-auto object-contain drop-shadow-[0_0_12px_rgba(56,189,248,0.45)] shrink-0"
          />
          <div className="min-w-0">
            <p className="text-lg sm:text-xl font-black tracking-tight text-white leading-none">
              UDYVEXA
            </p>
            <p className="text-[9.5px] sm:text-[10px] font-medium text-slate-300/85 tracking-wide mt-0.5 truncate">
              Software &amp; Digital Technologies Pvt. Ltd.
            </p>
          </div>
        </div>
      </motion.header>

      {/* SIDE-BY-SIDE STAGE: Orbital Animation (Left) + Glassmorphic Login Card (Right) */}
      <main className="relative z-20 flex-1 flex items-center justify-center px-4 sm:px-8 py-6">
        <div className="w-full max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 items-center gap-8 xl:gap-12">
          <div className="hidden lg:flex lg:col-span-7 items-center justify-center">
            <OrbitalStage authStage={authStage} scene={scene} />
          </div>

          <div className="lg:col-span-5 flex items-center justify-center lg:justify-end">
            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.48, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
              className="w-full max-w-[420px] rounded-2xl bg-[#071936]/58 backdrop-blur-md border border-sky-300/28 shadow-[0_24px_80px_rgba(2,8,23,0.75)] p-6 sm:p-8 relative overflow-hidden"
            >
          {/* Subtle Top Specular Glass Edge */}
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-sky-300/60 to-transparent pointer-events-none" />

          <div className="mb-6">
            <span className="inline-block text-[10.5px] font-bold uppercase tracking-[0.18em] text-sky-300 mb-1.5">
              Administration Console
            </span>
            <h1 className="text-2xl sm:text-[28px] font-black text-white tracking-tight leading-tight">
              Login to Portal
            </h1>
            <p className="text-xs sm:text-[13px] text-slate-300/85 mt-1.5 leading-relaxed">
              Enter your corporate credentials to access attendance, leave governance, sprints, and payroll.
            </p>
          </div>

          <form onSubmit={submit} className="space-y-4">
            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -6, height: 0 }}
                  animate={{ opacity: 1, y: 0, height: "auto" }}
                  exit={{ opacity: 0, y: -6, height: 0 }}
                  className="p-3.5 bg-rose-500/15 border border-rose-400/35 rounded-xl flex items-start gap-2.5 text-xs overflow-hidden"
                >
                  <AlertCircle className="w-4 h-4 text-rose-300 shrink-0 mt-0.5" />
                  <p className="text-rose-200 font-medium">{error}</p>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Email Field */}
            <div>
              <label
                htmlFor="admin-email"
                className="block text-[11px] font-bold text-slate-200 mb-1.5 uppercase tracking-wider"
              >
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  id="admin-email"
                  name="email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError("");
                  }}
                  onFocus={() => setFocusedField("email")}
                  onBlur={() => setFocusedField(null)}
                  required
                  className="w-full pl-10 pr-4 py-2.5 sm:py-3 text-sm border border-sky-200/20 rounded-xl focus:border-[#38bdf8] focus:ring-4 focus:ring-[#38bdf8]/20 outline-none transition bg-[#051126]/65 focus:bg-[#081b3b]/80 text-white placeholder:text-slate-400"
                  placeholder="admin@udyvexa.com"
                  autoComplete="email"
                />
              </div>
            </div>

            {/* Password Field */}
            <div>
              <label
                htmlFor="admin-password"
                className="block text-[11px] font-bold text-slate-200 mb-1.5 uppercase tracking-wider"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  id="admin-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError("");
                  }}
                  onFocus={() => setFocusedField("password")}
                  onBlur={() => setFocusedField(null)}
                  required
                  className="w-full pl-10 pr-11 py-2.5 sm:py-3 text-sm border border-sky-200/20 rounded-xl focus:border-[#38bdf8] focus:ring-4 focus:ring-[#38bdf8]/20 outline-none transition bg-[#051126]/65 focus:bg-[#081b3b]/80 text-white placeholder:text-slate-400"
                  placeholder="Enter your security password"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 transition cursor-pointer"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 sm:py-3.5 mt-1 bg-gradient-to-r from-[#0256c7] via-[#018ffc] to-[#0ea5e9] hover:brightness-110 text-white font-bold rounded-xl shadow-[0_10px_30px_rgba(1,143,252,0.35)] hover:shadow-[0_14px_34px_rgba(14,165,233,0.45)] active:scale-[0.99] disabled:opacity-60 transition-all text-sm cursor-pointer inline-flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Authenticating...</span>
                </>
              ) : (
                <>
                  <span>Login</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
            </motion.div>
          </div>
        </div>
      </main>

      {/* BOTTOM FOOTER ROW: Company Name (Right) */}
      <footer className="relative z-20 flex items-center justify-end px-5 sm:px-8 py-4 border-t border-white/10 text-[11px]">
        <span className="text-slate-400">
          UDYVEXA Software &amp; Digital Technologies Pvt. Ltd.
        </span>
      </footer>

      <CookieConsent onAccept={accept} />
    </div>
  );
}

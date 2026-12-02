import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import axios from "../axiosConfig";
import {
  Mail,
  Lock,
  AlertCircle,
  Eye,
  EyeOff,
  ShieldCheck,
  ArrowRight,
  Loader2,
} from "lucide-react";
import UdyvexaLogo from "../assets/udyvexa-logo.png";
import LoginShowcase from "./LoginShowcase";
import CookieConsent from "../components/CookieConsent";
import useCookieConsent from "../hooks/useCookieConsent";

export default function AdminLogin({ onLogin }) {
  const { consentGiven, accept } = useCookieConsent();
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
    <div className="min-h-screen w-full grid lg:grid-cols-12 bg-white text-slate-800">
      {/* LEFT WORKSPACE: Left-Aligned Editorial Sign-In */}
      <div className="lg:col-span-5 flex flex-col justify-between px-6 sm:px-10 xl:px-14 py-8 bg-white relative">
        {/* Top Brand Row */}
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="flex items-center justify-between gap-3"
        >
          <img
            src={UdyvexaLogo}
            alt="UDYVEXA"
            className="h-9 w-auto object-contain"
          />
          <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-sky-50 text-[#018ffc] border border-sky-200/70 inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5" />
            Enterprise Portal
          </span>
        </motion.div>

        {/* Main Sign-In Form Block */}
        <motion.div
          initial={{ opacity: 0, x: -18 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.45, delay: 0.08 }}
          className="w-full max-w-md mx-auto lg:mx-0 my-auto py-10"
        >
          <div className="mb-8">
            <span className="inline-block text-[11px] font-bold uppercase tracking-[0.18em] text-[#018ffc] mb-2">
              Administration Console
            </span>
            <h1 className="text-3xl font-black text-[#102B50] tracking-tight">
              Sign in to Portal
            </h1>
            <p className="text-sm text-slate-500 mt-1.5 leading-relaxed">
              Enter your corporate credentials to access attendance, leave governance, sprints, and payroll.
            </p>
          </div>

          <form onSubmit={submit} className="space-y-5">
            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -6, height: 0 }}
                  animate={{ opacity: 1, y: 0, height: "auto" }}
                  exit={{ opacity: 0, y: -6, height: 0 }}
                  className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2.5 text-xs overflow-hidden"
                >
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <p className="text-rose-700 font-medium">{error}</p>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Email Field */}
            <div>
              <label
                htmlFor="admin-email"
                className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider"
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
                  className="w-full pl-10 pr-4 py-3 text-sm border border-slate-200 rounded-xl focus:border-[#018ffc] focus:ring-4 focus:ring-[#018ffc]/15 outline-none transition bg-slate-50/70 focus:bg-white text-slate-800"
                  placeholder="admin@udyvexa.com"
                  autoComplete="email"
                />
              </div>
            </div>

            {/* Password Field */}
            <div>
              <label
                htmlFor="admin-password"
                className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider"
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
                  className="w-full pl-10 pr-11 py-3 text-sm border border-slate-200 rounded-xl focus:border-[#018ffc] focus:ring-4 focus:ring-[#018ffc]/15 outline-none transition bg-slate-50/70 focus:bg-white text-slate-800"
                  placeholder="Enter your security password"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition cursor-pointer"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 bg-gradient-to-r from-[#092344] via-[#102B50] to-[#018ffc] hover:to-[#0077d6] text-white font-bold rounded-xl shadow-lg shadow-blue-900/20 hover:shadow-xl active:scale-[0.99] disabled:opacity-60 transition-all text-sm cursor-pointer inline-flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Authenticating...</span>
                </>
              ) : (
                <>
                  <span>Sign In to Portal</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </motion.div>

        {/* Bottom Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-slate-100 text-[11px] text-slate-400">
          <span>UDYVEXA Software &amp; Digital Technologies Pvt. Ltd.</span>
          <span className="font-semibold text-slate-500">TLS 1.3 Secured</span>
        </div>
      </div>

      {/* RIGHT VISUAL STAGE: Software Company Telemetry Showcase */}
      <div className="hidden lg:block lg:col-span-7">
        <LoginShowcase authStage={authStage} />
      </div>

      <CookieConsent onAccept={accept} />
    </div>
  );
}

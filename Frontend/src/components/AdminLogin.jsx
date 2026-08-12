import { useState } from "react";
import axios from "../axiosConfig";
import { Mail, Lock, AlertCircle, Eye, EyeOff } from "lucide-react";
import Logo from "../assets/AspireLogo.webp";
import Mascot from "./Mascot";
import CookieConsent from "../components/CookieConsent";
import useCookieConsent from "../hooks/useCookieConsent";

export default function AdminLogin({ onLogin }) {
  const { consentGiven, accept } = useCookieConsent();
  const [attemptedWithoutConsent, setAttemptedWithoutConsent] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [expression, setExpression] = useState("neutral");

  // 👇 RESTORED MISSING FUNCTIONS (Fixes your React error)
  const onEmailFocus = () => setExpression("surprised");
  const onEmailBlur = () => setExpression("neutral");
  const onPasswordFocus = () => setExpression("nervous");
  const onPasswordBlur = () => setExpression("neutral");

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
    <div className="min-h-screen bg-linear-to-br from-slate-50 via-indigo-50 to-slate-100">
      <nav className="bg-white/80 backdrop-blur-md border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 flex items-center justify-center">
              <img src={Logo} className="w-10 h-10" />
            </div>
            <h1 className="text-xl font-bold text-indigo-900">
              AspireNext Admin
            </h1>
          </div>
        </div>
      </nav>

      <div className="flex items-center justify-center px-6 py-16">
        <div className="flex items-center justify-center px-4 py-5">
          <div className="w-full max-w-5xl grid md:grid-cols-2 bg-white/80 backdrop-blur-xl rounded-3xl shadow-2xl overflow-hidden border border-slate-200">
            {/* LEFT SIDE */}
            <div className="hidden md:flex flex-col justify-center items-center bg-linear-to-br from-indigo-600 to-indigo-500 p-10 relative">
              <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/connected.png')] opacity-10"></div>

              {/* Mascot */}
              <div className="w-full flex items-center justify-center">
                <Mascot
                  expression={expression}
                  className="w-[320px] h-[320px]"
                />
              </div>

              <div className="text-center space-y-2 z-10 mt-4">
                <h2 className="text-3xl text-indigo-100 font-bold">
                  Secure Admin Access
                </h2>
                <p className="text-indigo-100 max-w-sm">
                  Manage your platform with advanced administrative tools.
                </p>
              </div>
            </div>

            {/* RIGHT SIDE - FORM */}
            <div className="flex items-center justify-center p-10">
              <form onSubmit={submit} className="w-full max-w-md space-y-6">
                <div className="text-center">
                  <div className="flex items-center justify-center mb-4">
                    <img src={Logo} alt="AspireNext" className="w-14 h-14" />
                  </div>
                  <h2 className="text-3xl font-bold text-slate-800">
                    Admin Login
                  </h2>
                  <p className="text-slate-500 mt-2 text-sm">
                    Sign in to access the AspireNext Dashboard
                  </p>
                </div>

                {error && (
                  <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3 animate-fade-in">
                    <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
                    <p className="text-red-700 text-sm">{error}</p>
                  </div>
                )}

                <div className="space-y-5">
                  {/* Email */}
                  <div>
                    <label htmlFor="admin-email" className="block text-sm font-semibold text-slate-700 mb-2">
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                      <input
                        id="admin-email"
                        name="email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        onFocus={onEmailFocus}
                        onBlur={onEmailBlur}
                        required
                        className="w-full pl-12 pr-4 py-3 border-2 border-slate-200 rounded-xl focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 outline-none transition bg-slate-50 focus:bg-white"
                        placeholder="admin@aspirenext.com"
                        autoComplete="email"
                      />
                    </div>
                  </div>

                  {/* Password */}
                  <div>
                    <label htmlFor="admin-password" className="block text-sm font-semibold text-slate-700 mb-2">
                      Password
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                      <input
                        id="admin-password"
                        name="password"
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        onFocus={onPasswordFocus}
                        onBlur={onPasswordBlur}
                        required
                        className="w-full pl-12 pr-12 py-3 border-2 border-slate-200 rounded-xl focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 outline-none transition bg-slate-50 focus:bg-white"
                        placeholder="Enter your password"
                        autoComplete="current-password"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      >
                        {showPassword ? (
                          <EyeOff size={20} />
                        ) : (
                          <Eye size={20} />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {attemptedWithoutConsent && !consentGiven && (
                  <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg text-yellow-800 text-sm animate-fade-in">
                    Please accept cookies to login.
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 bg-linear-to-r from-indigo-600 to-violet-600 text-white font-semibold rounded-xl shadow-lg hover:shadow-xl hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 transition-all duration-200"
                >
                  {loading ? "Logging in..." : "Login to Dashboard"}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
      <CookieConsent onAccept={accept} />
    </div>
  );
}

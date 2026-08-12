import { useEffect, useState } from "react";
import { ShieldCheck, X } from "lucide-react";

export default function CookieConsent({ onAccept }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const consent = localStorage.getItem("cookie_consent");
    if (!consent) setVisible(true);
  }, []);

  const acceptCookies = () => {
    localStorage.setItem("cookie_consent", "true");
    setVisible(false);
    onAccept();
  };

  const declineCookies = () => {
    alert(
      "Cookies are required for login. You won't be able to sign in without accepting cookies."
    );
  };

  if (!visible) return null;

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 w-[90%] max-w-md animate-slide-up">
      <div className="bg-white shadow-2xl rounded-2xl p-5 border border-slate-200 backdrop-blur-xl">
        <div className="flex items-start gap-4">
          <ShieldCheck className="w-8 h-8 text-indigo-600 shrink-0" />
          <div className="flex-1">
            <h3 className="text-lg font-bold text-slate-800">
              We Value Your Privacy
            </h3>
            <p className="text-slate-600 text-sm mt-1 leading-relaxed">
              To sign in securely, we use cookies to store your authentication
              session. Please allow cookies to continue.
            </p>
          </div>

          <button
            onClick={() => setVisible(false)}
            className="text-slate-400 hover:text-slate-600"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex justify-end gap-3 mt-5">
          <button
            onClick={declineCookies}
            className="text-slate-600 hover:text-slate-800 text-sm font-medium"
          >
            Decline
          </button>

          <button
            onClick={acceptCookies}
            className="px-5 py-2 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-700 shadow-md"
          >
            Accept Cookies
          </button>
        </div>
      </div>
    </div>
  );
}

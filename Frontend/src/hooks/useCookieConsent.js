import { useEffect, useState } from "react";

export default function useCookieConsent() {
  const [consentGiven, setConsentGiven] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("cookie_consent");
    if (saved === "true") setConsentGiven(true);
  }, []);

  const accept = () => {
    localStorage.setItem("cookie_consent", "true");
    setConsentGiven(true);
  };

  return { consentGiven, accept };
}

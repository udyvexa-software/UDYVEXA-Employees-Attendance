// ClockIST.jsx
import React, { useEffect, useState } from "react";

export default function ClockIST() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const tick = () => setNow(new Date());
    const msToNext = 1000 - (Date.now() % 1000);
    const t = setTimeout(() => {
      tick();
      const iv = setInterval(tick, 1000);
      ClockIST._iv = iv;
    }, msToNext);
    return () => {
      clearTimeout(t);
      if (ClockIST._iv) clearInterval(ClockIST._iv);
    };
  }, []);

  const formatted = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",

    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(now);

  return (
    <div className="text-right">
      <div className="text-xs text-slate-400">Current time (IST)</div>
      <div className="text-lg font-medium text-slate-800">{formatted}</div>
    </div>
  );
}

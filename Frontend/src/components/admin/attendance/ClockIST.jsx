// ClockIST.jsx
import React, { useEffect, useState } from "react";

export default function ClockIST({ inline = false, className = "text-slate-700" }) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    let iv = null;
    const tick = () => setNow(new Date());
    const msToNext = 1000 - (Date.now() % 1000);
    const t = setTimeout(() => {
      tick();
      iv = setInterval(tick, 1000);
    }, msToNext);
    return () => {
      clearTimeout(t);
      if (iv) clearInterval(iv);
    };
  }, []);

  const formatted = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  })
    .format(now)
    .toUpperCase();

  if (inline) {
    return (
      <span className={`tabular-nums font-medium ${className}`}>
        {formatted}
      </span>
    );
  }

  return (
    <div className={`text-right ${className}`}>
      <div className="text-xs text-slate-400">Current time (IST)</div>
      <div className="text-lg font-medium text-slate-800 tabular-nums">{formatted}</div>
    </div>
  );
}

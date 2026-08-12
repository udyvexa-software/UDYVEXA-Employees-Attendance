// src/components/Mascot.jsx
import React, { useEffect, useRef, useState } from "react";

export default function Mascot({ expression = "neutral", className = "" }) {
  const [mouse, setMouse] = useState({
    x: window.innerWidth / 2,
    y: window.innerHeight / 2,
  });
  const [blink, setBlink] = useState(false);
  const pos = useRef({ x: 0, y: 0 });
  const target = useRef({ x: 0, y: 0 });
  const faceRef = useRef(null);

  // global mouse tracking
  useEffect(() => {
    const onMove = (e) => setMouse({ x: e.clientX, y: e.clientY });
    window.addEventListener("mousemove", onMove);
    return () => window.removeEventListener("mousemove", onMove);
  }, []);

  // calculate eye target
  useEffect(() => {
    const box = faceRef.current?.getBoundingClientRect();
    if (!box) return;
    const cx = box.left + box.width / 2;
    const cy = box.top + box.height / 2;
    const dx = mouse.x - cx;
    const dy = mouse.y - cy;
    const max = 10;
    const nx = Math.max(-max, Math.min(max, (dx / (box.width / 2)) * max));
    const ny = Math.max(-max, Math.min(max, (dy / (box.height / 2)) * max));
    target.current.x = nx;
    target.current.y = ny;
  }, [mouse]);

  // smooth movement
  useEffect(() => {
    const smooth = 0.12;
    const animate = () => {
      pos.current.x += (target.current.x - pos.current.x) * smooth;
      pos.current.y += (target.current.y - pos.current.y) * smooth;
      requestAnimationFrame(animate);
    };
    requestAnimationFrame(animate);
  }, []);

  // blinking
  useEffect(() => {
    let running = true;
    const loop = () => {
      const t = 2500 + Math.random() * 3000;
      setTimeout(() => {
        if (!running) return;
        setBlink(true);
        setTimeout(() => setBlink(false), 120);
        loop();
      }, t);
    };
    loop();
    return () => (running = false);
  }, []);

  const isSurprised = expression === "surprised";
  const isNervous = expression === "nervous";

  // head rotation angles
  const headRotation = isNervous ? -20 : pos.current.x * 0.05; // turn away when nervous
  const headTranslateX = isNervous ? -25 : 0; // move slightly left

  return (
    <div className={`relative flex items-center justify-center ${className}`}>
      <svg
        ref={faceRef}
        width="300"
        height="300"
        viewBox="0 0 300 300"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#818cf8" />
            <stop offset="100%" stopColor="#a5b4fc" />
          </linearGradient>
        </defs>

        {/* background circle */}
        <circle cx="150" cy="150" r="140" fill="url(#bg)" />

        {/* face group (moves/rotates when nervous) */}
        <g
          transform={`translate(${
            150 + headTranslateX
          },150) rotate(${headRotation}) translate(-150,-150)`}
        >
          {/* face base */}
          <circle cx="150" cy="150" r="80" fill="#fdebd0" />

          {/* eyebrows */}
          <path
            d={isSurprised ? "M110 115 q20 -15 40 0" : "M110 115 q20 -5 40 0"}
            stroke="#1e293b"
            strokeWidth="4"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d={isSurprised ? "M170 115 q20 -15 40 0" : "M170 115 q20 -5 40 0"}
            stroke="#1e293b"
            strokeWidth="4"
            strokeLinecap="round"
            fill="none"
          />

          {/* eyes */}
          {blink ? (
            <>
              <path
                d="M115 140 q20 6 40 0"
                stroke="#1e293b"
                strokeWidth="3"
                fill="none"
                strokeLinecap="round"
              />
              <path
                d="M165 140 q20 6 40 0"
                stroke="#1e293b"
                strokeWidth="3"
                fill="none"
                strokeLinecap="round"
              />
            </>
          ) : (
            <>
              <ellipse cx="130" cy="140" rx="18" ry="12" fill="#fff" />
              <ellipse cx="190" cy="140" rx="18" ry="12" fill="#fff" />

              {/* pupils */}
              <circle
                cx={130 + (isNervous ? -10 : pos.current.x)}
                cy={140 + (isNervous ? 2 : pos.current.y)}
                r="6"
                fill="#1f2937"
              />
              <circle
                cx={190 + (isNervous ? -10 : pos.current.x)}
                cy={140 + (isNervous ? 2 : pos.current.y)}
                r="6"
                fill="#1f2937"
              />

              {/* highlights */}
              <circle
                cx={128 + (isNervous ? -10 : pos.current.x)}
                cy={138 + (isNervous ? 2 : pos.current.y)}
                r="2"
                fill="#fff"
                opacity="0.9"
              />
              <circle
                cx={188 + (isNervous ? -10 : pos.current.x)}
                cy={138 + (isNervous ? 2 : pos.current.y)}
                r="2"
                fill="#fff"
                opacity="0.9"
              />
            </>
          )}

          {/* cheeks */}
          {(expression === "neutral" || isNervous) && (
            <>
              <circle
                cx="115"
                cy="165"
                r="8"
                fill="#fda4af"
                opacity={isNervous ? 0.9 : 0.4}
              />
              <circle
                cx="185"
                cy="165"
                r="8"
                fill="#fda4af"
                opacity={isNervous ? 0.9 : 0.4}
              />
            </>
          )}

          {/* mouth */}
          {isSurprised ? (
            <circle cx="150" cy="180" r="8" fill="#f87171" />
          ) : isNervous ? (
            <path
              d="M135 185 q15 6 30 -2"
              stroke="#1f2937"
              strokeWidth="3"
              fill="none"
              strokeLinecap="round"
            />
          ) : (
            <path
              d="M130 180 q20 10 40 0"
              stroke="#1f2937"
              strokeWidth="3"
              fill="none"
              strokeLinecap="round"
            />
          )}
        </g>
      </svg>
    </div>
  );
}

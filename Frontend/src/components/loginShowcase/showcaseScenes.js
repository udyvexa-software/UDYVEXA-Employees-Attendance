import { useEffect, useState } from "react";

/**
 * Visual-only auto-transitioning scene themes (palettes and graphic parameters)
 * for the animation-only LoginShowcase panel.
 */

export const SHOWCASE_SCENES = [
  {
    id: "studio",
    palette: {
      primary: "#38bdf8",
      secondary: "#818cf8",
      tertiary: "#22d3ee",
      auroraFrom: "from-cyan-400/25",
      auroraVia: "via-sky-500/20",
      auroraTo: "to-indigo-500/25",
    },
    topLeft: {
      kind: "sparkline",
      points: [28, 34, 26, 46, 38, 62, 48, 72, 58, 66],
    },
    bottomRight: {
      bars: [0.55, 0.82, 0.68, 0.94, 0.76],
    },
  },
  {
    id: "attendance",
    palette: {
      primary: "#22d3ee",
      secondary: "#0ea5e9",
      tertiary: "#34d399",
      auroraFrom: "from-teal-400/25",
      auroraVia: "via-cyan-500/20",
      auroraTo: "to-sky-500/25",
    },
    topLeft: {
      kind: "radial",
      percent: 86,
    },
    bottomRight: {
      bars: [0.72, 0.9, 0.64, 0.88, 0.95],
    },
  },
  {
    id: "sprints",
    palette: {
      primary: "#818cf8",
      secondary: "#38bdf8",
      tertiary: "#a78bfa",
      auroraFrom: "from-indigo-400/25",
      auroraVia: "via-sky-500/20",
      auroraTo: "to-violet-500/25",
    },
    topLeft: {
      kind: "bars",
      values: [48, 64, 58, 76, 84, 92],
    },
    bottomRight: {
      bars: [0.62, 0.78, 0.92, 0.7, 0.86],
    },
  },
  {
    id: "payroll",
    palette: {
      primary: "#34d399",
      secondary: "#38bdf8",
      tertiary: "#2dd4bf",
      auroraFrom: "from-emerald-400/25",
      auroraVia: "via-cyan-500/20",
      auroraTo: "to-sky-500/25",
    },
    topLeft: {
      kind: "sparkline",
      points: [40, 48, 52, 60, 68, 74, 82, 88, 94, 98],
    },
    bottomRight: {
      bars: [0.85, 0.92, 0.88, 0.96, 0.91],
    },
  },
];

export const SCENE_DURATION_MS = 5500;

export function useShowcaseScene() {
  const [sceneIdx, setSceneIdx] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setSceneIdx((prev) => (prev + 1) % SHOWCASE_SCENES.length);
    }, SCENE_DURATION_MS);
    return () => clearInterval(timer);
  }, []);

  return SHOWCASE_SCENES[sceneIdx];
}

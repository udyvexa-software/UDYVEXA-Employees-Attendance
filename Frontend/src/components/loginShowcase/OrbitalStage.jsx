import React from "react";
import OrbitalCore from "./OrbitalCore";
import FloatingTelemetryCards from "./FloatingTelemetryCards";

/**
 * Unobstructed side-by-side orbital animation stage housing the glowing 3D
 * core and surrounding floating glassmorphic graphic widgets.
 */
export default function OrbitalStage({ scene, authStage = "idle" }) {
  return (
    <div
      aria-hidden="true"
      className="relative w-full max-w-[680px] xl:max-w-[720px] h-[460px] xl:h-[520px] mx-auto select-none pointer-events-none"
    >
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10">
        <OrbitalCore scene={scene} authStage={authStage} />
      </div>

      <FloatingTelemetryCards scene={scene} authStage={authStage} />
    </div>
  );
}

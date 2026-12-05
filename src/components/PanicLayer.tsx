import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { noise } from "./timeline";

/** Kalp atışı: iki kısa vuruş, sonra sessizlik. */
const heartbeat = (frame: number): number => {
  const t = frame % 26;
  return Math.max(Math.exp(-((t - 2) ** 2) / 6), 0.7 * Math.exp(-((t - 8) ** 2) / 6));
};

/** Gerilim yükseldikçe sahne titrer ve kenarlar kırmızı nabızla atar. */
export const PanicLayer: React.FC<{ level: number; children: React.ReactNode }> = ({ level, children }) => {
  const frame = useCurrentFrame();
  if (level <= 0.3) return <>{children}</>;
  const beat = heartbeat(frame);
  const shake = Math.max(0, level - 0.55) * 16;
  const dx = (noise(frame) - 0.5) * shake;
  const dy = (noise(frame + 99) - 0.5) * shake;

  return (
    <>
      <AbsoluteFill style={{ transform: `translate(${dx}px, ${dy}px) scale(${1 + 0.012 * level + beat * 0.008 * level})` }}>
        {children}
      </AbsoluteFill>
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          background: "radial-gradient(70% 62% at 50% 50%, rgba(229,40,50,0) 52%, rgba(229,40,50,0.85) 100%)",
          opacity: level * (0.22 + 0.5 * beat),
        }}
      />
    </>
  );
};

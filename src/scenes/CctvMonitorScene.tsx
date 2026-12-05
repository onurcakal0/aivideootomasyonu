import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import type { CctvMonitorScene as SceneType, CastMember } from "../types/episode";
import { ENVIRONMENTS } from "../environments";
import { stageMetrics, useStageViewport } from "../components/EnvironmentStage";
import { CHAR_H, ProceduralCharacter } from "../components/ProceduralCharacter";
import { CastStage } from "../components/CastStage";
import { Panel } from "../components/Panel";
import { noise } from "../components/timeline";
import { useThemePreset } from "../themes/ThemeContext";

type Props = { scene: SceneType };

const MONO = '"JetBrains Mono", "SF Mono", ui-monospace, monospace';

const clockAt = (start: string, seconds: number): string => {
  const [h = 0, m = 0, s = 0] = start.split(":").map(Number);
  const t = (h * 3600 + m * 60 + s + seconds) % 86400;
  return [Math.floor(t / 3600), Math.floor((t % 3600) / 60), t % 60].map((v) => String(v).padStart(2, "0")).join(":");
};

/** Kameradan uzakta yürüyen karanlık siluetler. */
const Walkers: React.FC<{ scene: SceneType; total: number }> = ({ scene, total }) => {
  const frame = useCurrentFrame();
  const { width, height } = useStageViewport();
  const module = ENVIRONMENTS[scene.location];
  const Environment = module.Component;
  const anchor = module.anchor("standing", scene.locationVariant);
  const focus = scene.focusX ?? anchor.x;
  const { scale } = stageMetrics(width, height, focus, true);
  const characters: CastMember[] = scene.characters ?? [];

  return (
    <Environment timeOfDay={scene.timeOfDay ?? "night"} atmosphere={scene.atmosphere ?? "none"} cameraMove={scene.cameraMove ?? "static"} variant={scene.locationVariant} focusX={focus}>
      {characters.map((m, i) => {
        const dir = m.facing === "right" ? 1 : -1;
        const start = { left: -220, center: -50, right: 220, far: 70 }[m.position];
        const standing = m.pose !== undefined && m.pose !== "walking";
        const x = focus + start + (standing ? 0 : dir * (frame / Math.max(1, total)) * 260);
        const depth = m.position === "far" ? 0.55 : 0.74;
        return (
          <div key={`${m.config.id}-${i}`} style={{ position: "absolute", left: x * scale, top: (Math.min(anchor.y, 1020) - (m.position === "far" ? 150 : 70)) * scale, transform: "translate(-50%, -100%)", filter: "brightness(0.22) contrast(1.2)" }}>
            <ProceduralCharacter config={{ ...m.config, pose: m.pose ?? "walking" }} facing={m.facing} seed={i * 11} height={CHAR_H * anchor.scale * depth * scale} />
          </div>
        );
      })}
    </Environment>
  );
};

/** Güvenlik / araç kamerası: monokrom görüntü, REC, canlı saat, tarama çizgisi. */
export const CctvMonitorScene: React.FC<Props> = ({ scene }) => {
  const frame = useCurrentFrame();
  const video = useVideoConfig();
  const preset = useThemePreset();
  const { width, height, fps } = video;
  const total = scene.durationInFrames ?? video.durationInFrames;
  const portrait = height > width;
  const dash = scene.mode === "dashcam";
  const box = portrait ? { x: 0, y: 130, w: width, h: height - 470 } : { x: 0, y: 0, w: width, h: height };
  const tint = dash ? "#9AA6AC" : "#7FC79A";
  const jitter = noise(Math.floor(frame / 3)) > 0.93 ? (noise(frame) - 0.5) * 14 : 0;

  const hud: React.CSSProperties = { position: "absolute", fontFamily: MONO, fontSize: 32, fontWeight: 700, color: "#EFFFF4", textShadow: "0 2px 6px #000", letterSpacing: 1.5 };

  return (
    <AbsoluteFill style={{ backgroundColor: "#060A08" }}>
      <Panel x={box.x} y={box.y} width={box.w} height={box.h} clock={total}>
        <AbsoluteFill style={{ filter: preset.dark ? "grayscale(1) contrast(1.12) brightness(2.1)" : "grayscale(1) contrast(1.18) brightness(0.96)", transform: `translateX(${jitter}px) scale(1.02)` }}>
          {scene.crowd ? <CastStage location={scene.location} variant={scene.locationVariant} timeOfDay={scene.timeOfDay ?? "night"} cameraMove="static" crowd={scene.crowd} focusX={scene.focusX} /> : <Walkers scene={scene} total={total} />}
        </AbsoluteFill>
        <AbsoluteFill style={{ background: tint, mixBlendMode: "multiply", opacity: 0.72 }} />
        <AbsoluteFill style={{ backgroundImage: "repeating-linear-gradient(0deg, rgba(0,0,0,0.3) 0 2px, transparent 2px 6px)" }} />
        <div style={{ position: "absolute", left: 0, right: 0, top: (frame * 9) % (box.h + 200) - 120, height: 100, background: "linear-gradient(180deg, transparent, rgba(220,255,230,0.12), transparent)" }} />
        <AbsoluteFill style={{ background: "radial-gradient(75% 70% at 50% 50%, transparent 55%, rgba(0,0,0,0.7) 100%)" }} />
        {dash ? (
          <svg width={box.w} height={box.h} viewBox="0 0 100 100" preserveAspectRatio="none" style={{ position: "absolute", inset: 0 }}>
            <path d="M0 100 V88 Q50 76 100 88 V100 Z" fill="#05070A" />
            <path d="M0 0 H6 L0 40 Z M100 0 H94 L100 40 Z" fill="#05070A" />
          </svg>
        ) : null}
        {/* köşe işaretleri */}
        {[{ top: 28, left: 28 }, { top: 28, right: 28 }, { bottom: 28, left: 28 }, { bottom: 28, right: 28 }].map((p, i) => (
          <div key={i} style={{ position: "absolute", width: 60, height: 60, borderColor: "rgba(235,255,240,0.8)", borderStyle: "solid", borderWidth: `${"top" in p ? 4 : 0}px ${"right" in p ? 4 : 0}px ${"bottom" in p ? 4 : 0}px ${"left" in p ? 4 : 0}px`, ...p }} />
        ))}
        <div style={{ ...hud, top: 62, left: 62, display: "flex", alignItems: "center", gap: 16 }}>
          <span style={{ width: 24, height: 24, borderRadius: 999, background: "#FF3B30", opacity: frame % fps < fps * 0.6 ? 1 : 0.1 }} />
          REC
        </div>
        <div style={{ ...hud, top: 62, right: 62 }}>{scene.cameraCode}</div>
        <div style={{ ...hud, bottom: 62, left: 62 }}>
          {scene.dateLabel ? `${scene.dateLabel}  ` : ""}
          {clockAt(scene.startClock, Math.floor(frame / fps))}
          <span style={{ opacity: 0.65 }}>:{String(frame % fps).padStart(2, "0")}</span>
        </div>
        {dash ? <div style={{ ...hud, bottom: 62, right: 62 }}>{38 + Math.round(noise(Math.floor(frame / 20)) * 6)} KM/H</div> : null}
        {scene.annotation && frame > total * 0.45 ? (
          <div style={{ ...hud, top: 130, left: 62, padding: "12px 22px", border: "4px solid #FF3B30", background: "rgba(0,0,0,0.6)", color: "#FFD8D5" }}>{scene.annotation}</div>
        ) : null}
      </Panel>
    </AbsoluteFill>
  );
};

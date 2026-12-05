import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import type { Episode, Scene } from "../types/episode";
import { requireSceneTiming } from "../types/episode";
import { useThemePreset } from "../themes/ThemeContext";
import { hexAlpha } from "../theme";

const digits = (value: string): number => Number(value.replace(/[^0-9]/g, ""));

const countdown = (start: string, elapsed: number): string => {
  const [h = 0, m = 0, s = 0] = start.split(":").map(Number);
  const t = Math.max(0, h * 3600 + m * 60 + s - elapsed);
  return [Math.floor(t / 3600), Math.floor((t % 3600) / 60), t % 60]
    .map((v) => String(v).padStart(2, "0"))
    .join(":");
};

/**
 * Çift sayaç: solda tutar (sahneden sahneye akarak değişir), sağda canlı geri
 * sayan süre. Değerler sahnelerden okunur; yazmayan sahne öncekini sürdürür.
 */
export const DualHud: React.FC<{ episode: Episode; current: Scene; visible: boolean }> = ({
  episode,
  current,
  visible,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { ui, dark } = useThemePreset();
  const labels = episode.hud.dual;
  if (!labels) return null;

  const index = episode.scenes.indexOf(current);
  const past = episode.scenes.slice(0, index + 1);
  const withValue = past.filter((s) => s.counterValue !== undefined);
  const value = withValue[withValue.length - 1]?.counterValue ?? "";
  const previous = withValue[withValue.length - 2]?.counterValue ?? value;
  const timed = [...past].reverse().find((s) => s.timeLeft !== undefined);
  const status = [...past].reverse().find((s) => s.counterStatus !== undefined)?.counterStatus ?? "neutral";

  const changedAt = withValue[withValue.length - 1]?.startFrame ?? 0;
  const t = interpolate(frame - changedAt, [0, 22], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const amount = Math.round(digits(previous) + (digits(value) - digits(previous)) * t);
  const shown = value.replace(/[0-9][0-9.,]*/, amount.toLocaleString("en-US"));
  const flash = previous === value ? 0 : 1 - t;

  const clock = timed?.timeLeft
    ? countdown(timed.timeLeft, Math.floor((frame - requireSceneTiming(timed).startFrame) / fps))
    : "";

  const red = "#E5484D";
  const green = dark ? "#3DD68C" : "#138A52";
  const color = status === "red" ? red : status === "green" ? green : ui.text.primary;
  const beat = status === "red" ? 0.5 + 0.5 * Math.sin(frame / 4) : 0;

  const chip = (label: string, text: string, tint: string, glow: number) => (
    <div
      style={{
        flex: 1,
        padding: "12px 28px 14px",
        borderRadius: ui.radius.md,
        background: ui.glass.fill,
        border: `3px solid ${status === "neutral" ? hexAlpha("#808890", 0.35) : tint}`,
        boxShadow: `${ui.shadow.card}, 0 0 ${glow * 44}px ${hexAlpha(red, glow * 0.8)}`,
      }}
    >
      <div style={{ fontFamily: ui.font.sans, fontSize: 21, fontWeight: 700, letterSpacing: 3, color: ui.text.muted }}>{label}</div>
      <div style={{ fontFamily: ui.font.mono, fontSize: 50, fontWeight: 800, lineHeight: 1.1, color: tint, fontVariantNumeric: "tabular-nums" }}>{text}</div>
    </div>
  );

  return (
    <AbsoluteFill style={{ pointerEvents: "none", opacity: visible ? 1 : 0 }}>
      <div style={{ position: "absolute", top: 34, left: 40, right: 40, display: "flex", gap: 22, transform: `scale(${1 + flash * 0.03})` }}>
        {chip(labels.primaryLabel, shown, color, beat)}
        {chip(labels.secondaryLabel, clock, status === "red" ? red : ui.text.primary, beat)}
      </div>
    </AbsoluteFill>
  );
};

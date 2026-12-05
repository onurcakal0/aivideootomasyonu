import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { Episode, FloatingUi, Line } from "../types/episode";
import { requireLineTiming } from "../types/episode";
import { hexAlpha } from "../theme";
import { useThemePreset } from "../themes/ThemeContext";
import { uiToneColor } from "../themes/themePresets";

type Props = {
  items: FloatingUi[];
  lines: Line[];
  episode?: Episode;
};

/** Türüne göre varsayılan konum (sahne yüzdesi). */
const DEFAULT_POS: Record<FloatingUi["kind"], { x: number; y: number }> = {
  notification: { x: 50, y: 14 },
  thought: { x: 70, y: 24 },
  phone: { x: 78, y: 54 },
  stat: { x: 20, y: 22 },
  caption: { x: 50, y: 80 },
};

const Card: React.FC<{ item: FloatingUi; frame: number }> = ({
  item,
  frame,
}) => {
  const preset = useThemePreset();
  const theme = preset.ui;
  const noir = preset.id === "noir_dark";
  const ink = (a: number) => hexAlpha(preset.ink, a);
  const panel = noir ? "rgba(18,18,22,0.84)" : theme.glass.fill;
  const color = uiToneColor(theme, item.tone ?? "accent");
  const float = Math.sin(frame / 34) * 5;

  const shell: React.CSSProperties = {
    background: panel,
    fontFamily: noir ? undefined : theme.font.sans,
    color: theme.text.primary,
    border: `1px solid ${hexAlpha(color, 0.34)}`,
    borderRadius: theme.radius.md,
    backdropFilter: "blur(20px)",
    boxShadow: noir
      ? `0 28px 70px -28px rgba(0,0,0,0.95), 0 0 60px -20px ${hexAlpha(color, 0.5)}`
      : theme.shadow.card,
    padding: "22px 28px",
    maxWidth: 620,
  };

  if (item.kind === "thought") {
    return (
      <div style={{ transform: `translateY(${float}px)` }}>
        <div
          style={{
            ...shell,
            borderRadius: 38,
            fontStyle: "italic",
            color: theme.text.secondary,
            fontSize: 34,
            lineHeight: 1.35,
          }}
        >
          {item.text}
        </div>
        {/* düşünce baloncuğunun kuyruğu */}
        <div style={{ display: "flex", gap: 10, marginTop: 10, marginLeft: 28 }}>
          <div style={{ width: 18, height: 18, borderRadius: 999, background: panel, border: `1px solid ${hexAlpha(color, 0.3)}` }} />
          <div style={{ width: 11, height: 11, borderRadius: 999, background: panel, marginTop: 12 }} />
        </div>
      </div>
    );
  }

  if (item.kind === "phone") {
    return (
      <div
        style={{
          ...shell,
          width: 380,
          padding: 20,
          borderRadius: 34,
          transform: `translateY(${float}px) rotate(-3deg)`,
        }}
      >
        <div style={{ height: 7, width: 90, borderRadius: 999, background: ink(0.14), margin: "0 auto 18px" }} />
        {item.title ? (
          <div style={{ fontSize: 22, letterSpacing: 2, textTransform: "uppercase", color: theme.text.muted, marginBottom: 10 }}>
            {item.title}
          </div>
        ) : null}
        <div style={{ fontSize: 30, lineHeight: 1.35, color: theme.text.primary, fontWeight: 600 }}>
          {item.text}
        </div>
      </div>
    );
  }

  if (item.kind === "stat") {
    return (
      <div style={{ ...shell, transform: `translateY(${float}px)`, display: "flex", alignItems: "baseline", gap: 18 }}>
        {item.title ? (
          <span style={{ fontSize: 24, letterSpacing: 1.6, textTransform: "uppercase", color: theme.text.muted, fontWeight: 600 }}>
            {item.title}
          </span>
        ) : null}
        <span style={{ fontFamily: theme.font.mono, fontSize: 56, fontWeight: 700, color, lineHeight: 1 }}>
          {item.text}
        </span>
      </div>
    );
  }

  if (item.kind === "caption") {
    return (
      <div
        style={{
          padding: "12px 26px",
          borderRadius: theme.radius.pill,
          background: noir ? "rgba(12,12,14,0.8)" : theme.glass.fill,
          border: `1px solid ${hexAlpha(color, 0.26)}`,
          backdropFilter: "blur(10px)",
          fontFamily: theme.font.mono,
          fontSize: 24,
          letterSpacing: 2.4,
          textTransform: "uppercase",
          color: theme.text.secondary,
        }}
      >
        {item.text}
      </div>
    );
  }

  /* notification */
  return (
    <div style={{ ...shell, transform: `translateY(${float}px)`, display: "flex", gap: 20, alignItems: "flex-start" }}>
      <div
        style={{
          width: 56,
          height: 56,
          borderRadius: 16,
          background: hexAlpha(color, 0.18),
          border: `1px solid ${hexAlpha(color, 0.45)}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color,
          fontSize: 28,
          flexShrink: 0,
        }}
      >
        !
      </div>
      <div>
        {item.title ? (
          <div style={{ fontSize: 24, letterSpacing: 1.4, textTransform: "uppercase", color, fontWeight: 700, marginBottom: 6 }}>
            {item.title}
          </div>
        ) : null}
        <div style={{ fontSize: 32, lineHeight: 1.3, color: theme.text.primary, fontWeight: 600 }}>
          {item.text}
        </div>
      </div>
    </div>
  );
};

/**
 * Mekânın üstünde yüzen cam efektli UI katmanı: kayan bildirimler, düşünce
 * baloncukları, mini telefon pencereleri ve tek satırlık istatistikler.
 */
export const FloatingUiLayer: React.FC<Props> = ({ items, lines }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <>
      {items.map((item, i) => {
        let from = 0;
        if (item.afterLine) {
          const line = lines.find((l) => l.id === item.afterLine);
          if (line) from = requireLineTiming(line).startFrame;
        }
        const local = frame - from;
        if (local < 0) return null;

        const enter = spring({
          frame: local,
          fps,
          config: { damping: 16, stiffness: 240, mass: 0.7 },
        });
        const exit = item.holdFrames
          ? interpolate(local, [item.holdFrames - 10, item.holdFrames], [1, 0], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            })
          : 1;
        if (exit <= 0) return null;

        const pos = {
          x: item.x ?? DEFAULT_POS[item.kind].x,
          y: item.y ?? DEFAULT_POS[item.kind].y,
        };

        return (
          <div
            key={`${item.kind}-${i}`}
            style={{
              position: "absolute",
              left: `${pos.x}%`,
              top: `${pos.y}%`,
              transform: `translate(-50%, -50%) translateY(${(1 - enter) * 26}px) scale(${
                0.94 + enter * 0.06
              })`,
              opacity: enter * exit,
              pointerEvents: "none",
            }}
          >
            <Card item={item} frame={frame} />
          </div>
        );
      })}
    </>
  );
};

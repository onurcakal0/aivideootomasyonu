import React from "react";
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import type { Hud, HudEvent, Tone } from "../types/episode";
import { hexAlpha } from "../theme";
import { useThemePreset } from "../themes/ThemeContext";
import { uiToneColor } from "../themes/themePresets";
import { Sfx } from "./Sfx";

type Props = {
  hud: Hud;
  /** Scene-level override for the top-left chip. */
  dayLabel?: string;
  /** Hidden on chapter cards and other full-bleed moments. */
  visible: boolean;
};

type ResolvedEvent = HudEvent & { atFrame: number };

const resolvedEvents = (hud: Hud): ResolvedEvent[] =>
  hud.events
    .filter((e): e is ResolvedEvent => typeof e.atFrame === "number")
    .slice()
    .sort((a, b) => a.atFrame - b.atFrame);

/**
 * Persistent heads-up display: a live counter top-right that pops on every
 * change, and an optional day/clock chip top-left.
 */
export const HudOverlay: React.FC<Props> = ({ hud, dayLabel, visible }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const theme = useThemePreset().ui;

  if (!hud.enabled) return null;

  const events = resolvedEvents(hud);
  const counter = hud.counter;

  // the most recent event at or before the current frame
  let current: ResolvedEvent | undefined;
  for (const event of events) {
    if (event.atFrame <= frame) current = event;
    else break;
  }

  const value = current?.value ?? counter?.initialValue ?? 0;
  const tone: Tone = current?.tone ?? counter?.tone ?? "accent";
  const color = uiToneColor(theme, tone);

  // pop animation on the latest change
  const sinceChange = current ? frame - current.atFrame : Infinity;
  const pop =
    sinceChange === Infinity
      ? 0
      : spring({
          frame: sinceChange,
          fps,
          config: { damping: 11, stiffness: 340, mass: 0.6 },
        });
  const popOut = interpolate(sinceChange, [0, 26], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const scale = 1 + pop * 0.16 * popOut;

  const fade = interpolate(frame, [0, 10], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const opacity = (visible ? 1 : 0) * fade;

  const label = dayLabel ?? hud.dayLabel;

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {/* sfx stay mounted even when the HUD is hidden */}
      {events.map((event, i) => (
        <Sfx key={`hud-sfx-${i}`} file={event.sfx} at={event.atFrame} />
      ))}

      <AbsoluteFill style={{ opacity, transition: "none" }}>
        {label ? (
          <div
            style={{
              position: "absolute",
              top: 52,
              left: 64,
              display: "flex",
              alignItems: "center",
              gap: 14,
              padding: "14px 26px",
              background: theme.glass.fill,
              border: theme.glass.border,
              borderRadius: theme.radius.pill,
              backdropFilter: "blur(14px)",
              fontFamily: theme.font.mono,
              fontSize: 26,
              letterSpacing: 2.5,
              color: theme.text.secondary,
              textTransform: "uppercase",
            }}
          >
            <span
              style={{
                width: 10,
                height: 10,
                borderRadius: 999,
                background: theme.accent.coral,
                boxShadow: `0 0 12px ${hexAlpha(theme.accent.coral, 0.9)}`,
              }}
            />
            {label}
          </div>
        ) : null}

        {counter ? (
          <div
            style={{
              position: "absolute",
              top: 46,
              right: 64,
              transform: `scale(${scale})`,
              transformOrigin: "100% 50%",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 22,
                padding: "18px 30px",
                background: theme.glass.fill,
                border: `1px solid ${hexAlpha(color, 0.28 + 0.4 * popOut)}`,
                borderRadius: theme.radius.md,
                backdropFilter: "blur(16px)",
                boxShadow: `0 20px 50px -24px rgba(0,0,0,0.9), 0 0 ${
                  18 + 42 * popOut
                }px ${hexAlpha(color, 0.18 + 0.3 * popOut)}`,
              }}
            >
              <span
                style={{
                  fontFamily: theme.font.sans,
                  fontSize: 24,
                  fontWeight: 600,
                  letterSpacing: 1.6,
                  textTransform: "uppercase",
                  color: theme.text.muted,
                }}
              >
                {counter.label}
              </span>
              <span
                style={{
                  fontFamily: theme.font.mono,
                  fontSize: 52,
                  fontWeight: 700,
                  lineHeight: 1,
                  color,
                  textShadow: `0 0 ${16 + 28 * popOut}px ${hexAlpha(
                    color,
                    0.55,
                  )}`,
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {counter.prefix ?? ""}
                {value}
                {counter.suffix ?? ""}
              </span>
            </div>

            {current?.note ? (
              <div
                style={{
                  marginTop: 12,
                  marginLeft: "auto",
                  width: "fit-content",
                  padding: "8px 18px",
                  borderRadius: theme.radius.pill,
                  background: hexAlpha(color, 0.14),
                  border: `1px solid ${hexAlpha(color, 0.3)}`,
                  color,
                  fontSize: 22,
                  fontWeight: 600,
                  opacity: popOut,
                  transform: `translateY(${(1 - popOut) * -8}px)`,
                }}
              >
                {current.note}
              </div>
            ) : null}
          </div>
        ) : null}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

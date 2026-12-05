import React from "react";
import { interpolate, spring, useVideoConfig } from "remotion";
import { hexAlpha } from "../theme";
import { useThemePreset } from "../themes/ThemeContext";
import { uiToneColor } from "../themes/themePresets";
import type { Tone } from "../types/episode";

type Props = {
  text: string;
  side: "left" | "right";
  tone: Tone;
  /** Frames since this bubble landed. */
  localFrame: number;
  timestamp?: string;
  /** Bubbles pushed up by newer ones lose a little contrast. */
  dimmed?: boolean;
};

/** Themed messaging bubble that drops in with a snappy spring. */
export const ChatBubble: React.FC<Props> = ({
  text,
  side,
  tone,
  localFrame,
  timestamp,
  dimmed = false,
}) => {
  const { fps } = useVideoConfig();
  const preset = useThemePreset();
  const theme = preset.ui;
  const ink = (a: number) => hexAlpha(preset.ink, a);
  const enter = spring({
    frame: localFrame,
    fps,
    config: { damping: 18, stiffness: 260, mass: 0.7 },
  });

  const isMine = side === "right";
  const accent = uiToneColor(theme, tone === "neutral" ? "ai" : tone);

  return (
    <div
      style={{
        display: "flex",
        justifyContent: isMine ? "flex-end" : "flex-start",
        opacity: interpolate(enter, [0, 1], [0, dimmed ? 0.62 : 1]),
        transform: `translateY(${(1 - enter) * 26}px) scale(${interpolate(
          enter,
          [0, 1],
          [0.94, 1],
        )})`,
      }}
    >
      <div
        style={{
          maxWidth: "78%",
          padding: "18px 24px",
          borderRadius: 22,
          borderBottomRightRadius: isMine ? 6 : 22,
          borderBottomLeftRadius: isMine ? 22 : 6,
          background: isMine
            ? hexAlpha(accent, 0.18)
            : ink(0.055),
          border: `1px solid ${
            isMine ? hexAlpha(accent, 0.38) : ink(0.09)
          }`,
          boxShadow: isMine
            ? `0 14px 34px -18px ${hexAlpha(accent, 0.7)}`
            : "0 14px 34px -22px rgba(0,0,0,0.9)",
        }}
      >
        <div
          style={{
            fontFamily: theme.font.sans,
            fontSize: 30,
            lineHeight: 1.4,
            color: theme.text.primary,
            fontWeight: 500,
          }}
        >
          {text}
        </div>
        {timestamp ? (
          <div
            style={{
              marginTop: 8,
              textAlign: "right",
              fontFamily: theme.font.mono,
              fontSize: 18,
              color: theme.text.muted,
            }}
          >
            {timestamp}
          </div>
        ) : null}
      </div>
    </div>
  );
};

type TypingProps = { side: "left" | "right"; frame: number };

/** Three-dot "typing…" indicator. */
export const TypingBubble: React.FC<TypingProps> = ({ side, frame }) => {
  const preset = useThemePreset();
  const theme = preset.ui;

  return (
  <div
    style={{
      display: "flex",
      justifyContent: side === "right" ? "flex-end" : "flex-start",
    }}
  >
    <div
      style={{
        display: "flex",
        gap: 9,
        alignItems: "center",
        padding: "20px 26px",
        borderRadius: 22,
        background: hexAlpha(preset.ink, 0.055),
        border: `1px solid ${hexAlpha(preset.ink, 0.09)}`,
      }}
    >
      {[0, 1, 2].map((i) => {
        const phase = Math.sin((frame / 5) - i * 0.9);
        return (
          <div
            key={i}
            style={{
              width: 12,
              height: 12,
              borderRadius: 999,
              background: theme.text.secondary,
              opacity: 0.35 + Math.max(0, phase) * 0.65,
              transform: `translateY(${-Math.max(0, phase) * 5}px)`,
            }}
          />
        );
      })}
    </div>
  </div>
  );
};

import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { hexAlpha } from "../theme";
import { useThemePreset } from "../themes/ThemeContext";
import { uiToneColor } from "../themes/themePresets";
import type { Tone } from "../types/episode";

type Props = {
  text: string;
  /** 0 -> 1 through the spoken line. Drives the word-by-word highlight. */
  progress: number;
  speakerName?: string;
  tone?: Tone;
  maxCharsPerChunk?: number;
  /** Açık temada gece sahnesi: kutusuz yazı beyaza döner. */
  onDark?: boolean;
  /** Kutusuz, isimsiz film altyazısı. */
  cinematic?: boolean;
  /** Frames since the line started — used for the entry animation. */
  localFrame: number;
};

/** Split a sentence into readable chunks without breaking words. */
export const chunkText = (text: string, maxChars: number): string[] => {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const chunks: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length > maxChars && current) {
      chunks.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }
  if (current) chunks.push(current);
  return chunks.length > 0 ? chunks : [text];
};

/**
 * Low-fatigue Turkish subtitle layer. Shows one chunk at a time and
 * brightens each word as it is spoken.
 */
export const KineticSubtitle: React.FC<Props> = ({
  text,
  progress,
  speakerName,
  tone = "neutral",
  maxCharsPerChunk = 76,
  localFrame,
  cinematic = false,
  onDark = false,
}) => {
  const frame = useCurrentFrame();
  const preset = useThemePreset();
  const theme = preset.ui;
  const noir = preset.id === "noir_dark";
  const chunks = chunkText(text, maxCharsPerChunk);

  // weight each chunk by its length so long chunks get more screen time
  const totalChars = chunks.reduce((a, c) => a + c.length, 0);
  let acc = 0;
  let chunkIndex = 0;
  let chunkProgress = 0;
  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i];
    if (!chunk) continue;
    const share = chunk.length / totalChars;
    if (progress <= acc + share || i === chunks.length - 1) {
      chunkIndex = i;
      chunkProgress = share > 0 ? (progress - acc) / share : 1;
      break;
    }
    acc += share;
  }

  const active = chunks[chunkIndex] ?? text;
  const words = active.split(" ");
  const spokenWords = Math.ceil(
    Math.min(1, Math.max(0, chunkProgress)) * words.length,
  );

  const entry = interpolate(localFrame, [0, 7], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const accentColor = uiToneColor(theme, tone === "neutral" ? "accent" : tone);

  return (
    <div
      style={{
        position: "absolute",
        bottom: 74,
        left: 0,
        right: 0,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 14,
        padding: cinematic ? "0 90px" : "0 220px",
        opacity: entry,
        transform: `translateY(${(1 - entry) * 14}px)`,
      }}
    >
      {speakerName && !cinematic ? (
        <div
          style={{
            padding: "6px 18px",
            borderRadius: theme.radius.pill,
            background: noir ? "rgba(12,12,14,0.85)" : theme.glass.fill,
            border: `1px solid ${hexAlpha(accentColor, 0.3)}`,
            backdropFilter: "blur(8px)",
            fontFamily: theme.font.mono,
            fontSize: 22,
            letterSpacing: 3,
            textTransform: "uppercase",
            color: accentColor,
          }}
        >
          {speakerName}
        </div>
      ) : null}

      <div
        style={{
          padding: "20px 42px",
          background: noir ? "rgba(12,12,14,0.78)" : theme.glass.fill,
          boxShadow: noir ? undefined : theme.shadow.card,
          border: `1px solid ${hexAlpha(accentColor, 0.18)}`,
          borderRadius: theme.radius.md,
          backdropFilter: "blur(10px)",
          textAlign: "center",
          maxWidth: 1420,
          ...(cinematic
            ? {
                background: "transparent",
                border: "none",
                boxShadow: "none",
                backdropFilter: "none",
                textShadow: preset.dark || onDark ? "0 3px 18px #000" : `0 0 14px ${preset.band}, 0 0 4px ${preset.band}`,
              }
            : {}),
        }}
      >
        <span
          style={{
            fontFamily: theme.font.sans,
            fontSize: 46,
            lineHeight: 1.34,
            fontWeight: 600,
            letterSpacing: -0.3,
          }}
        >
          {words.map((word, i) => {
            const spoken = i < spokenWords;
            const justSpoken = i === spokenWords - 1;
            return (
              <span
                key={`${chunkIndex}-${i}-${word}`}
                style={{
                  color: cinematic && onDark
                    ? spoken ? "#FFFFFF" : "rgba(255,255,255,0.5)"
                    : spoken ? theme.text.primary : theme.text.muted,
                  textShadow: justSpoken
                    ? `0 0 22px ${hexAlpha(accentColor, 0.45)}`
                    : undefined,
                  // tiny nudge on the word that just landed
                  display: "inline-block",
                  transform: justSpoken
                    ? `translateY(${-1.5 - Math.sin(frame / 3) * 0.5}px)`
                    : undefined,
                  marginRight: "0.28em",
                }}
              >
                {word}
              </span>
            );
          })}
        </span>
      </div>
    </div>
  );
};

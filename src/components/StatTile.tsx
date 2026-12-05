import React from "react";
import { interpolate, spring, useVideoConfig } from "remotion";
import type { StatCard, Tone } from "../types/episode";
import { hexAlpha } from "../theme";
import { useThemePreset } from "../themes/ThemeContext";
import { uiToneColor } from "../themes/themePresets";
import { GlassPanel } from "./GlassPanel";

type Props = {
  stat: StatCard;
  localFrame: number;
};

/** One statistic card in a DataReportScene grid. */
export const StatTile: React.FC<Props> = ({ stat, localFrame }) => {
  const { fps } = useVideoConfig();
  const enter = spring({
    frame: localFrame,
    fps,
    config: { damping: 20, stiffness: 230, mass: 0.7 },
  });
  const theme = useThemePreset().ui;
  const color = uiToneColor(theme, stat.tone);

  return (
    <GlassPanel
      radius={theme.radius.md}
      style={{
        padding: "32px 36px",
        opacity: enter,
        transform: `translateY(${(1 - enter) * 34}px) scale(${interpolate(
          enter,
          [0, 1],
          [0.96, 1],
        )})`,
        minWidth: 360,
        flex: 1,
      }}
    >
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          bottom: 0,
          width: 4,
          background: color,
          boxShadow: `0 0 24px ${hexAlpha(color, 0.65)}`,
        }}
      />
      <div
        style={{
          fontFamily: theme.font.sans,
          fontSize: 24,
          letterSpacing: 1.4,
          textTransform: "uppercase",
          color: theme.text.muted,
          fontWeight: 600,
        }}
      >
        {stat.label}
      </div>
      <div
        style={{
          marginTop: 14,
          display: "flex",
          alignItems: "baseline",
          gap: 10,
        }}
      >
        <span
          style={{
            fontFamily: theme.font.mono,
            fontSize: stat.value.length > 8 ? 56 : 72,
            fontWeight: 700,
            lineHeight: 1,
            color: theme.text.primary,
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {stat.value}
        </span>
        {stat.unit ? (
          <span style={{ fontSize: 34, color: theme.text.secondary }}>
            {stat.unit}
          </span>
        ) : null}
      </div>
      {stat.delta ? (
        <div
          style={{
            marginTop: 14,
            display: "inline-block",
            padding: "6px 16px",
            borderRadius: theme.radius.pill,
            background: hexAlpha(color, 0.14),
            border: `1px solid ${hexAlpha(color, 0.3)}`,
            color,
            fontSize: 22,
            fontWeight: 700,
          }}
        >
          {stat.delta}
        </div>
      ) : null}
    </GlassPanel>
  );
};

type ProgressProps = {
  label: string;
  percent: number;
  tone: Tone;
  localFrame: number;
};

/** Animated progress bar, e.g. "Hayat Düzeltildi: %61". */
export const ProgressBar: React.FC<ProgressProps> = ({
  label,
  percent,
  tone,
  localFrame,
}) => {
  const { fps } = useVideoConfig();
  const grow = spring({
    frame: localFrame,
    fps,
    config: { damping: 200, stiffness: 90, mass: 1 },
  });
  const shown = Math.round(percent * grow);
  const preset = useThemePreset();
  const theme = preset.ui;
  const color = uiToneColor(theme, tone);

  return (
    <div style={{ width: "100%" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-end",
          marginBottom: 16,
        }}
      >
        <span
          style={{
            fontFamily: theme.font.sans,
            fontSize: 34,
            fontWeight: 600,
            color: theme.text.primary,
          }}
        >
          {label}
        </span>
        <span
          style={{
            fontFamily: theme.font.mono,
            fontSize: 52,
            fontWeight: 700,
            color,
            fontVariantNumeric: "tabular-nums",
            textShadow: `0 0 26px ${hexAlpha(color, 0.5)}`,
          }}
        >
          %{shown}
        </span>
      </div>
      <div
        style={{
          height: 22,
          borderRadius: theme.radius.pill,
          background: hexAlpha(preset.ink, 0.06),
          border: theme.glass.border,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: `${percent * grow}%`,
            height: "100%",
            borderRadius: theme.radius.pill,
            background: `linear-gradient(90deg, ${hexAlpha(
              color,
              0.65,
            )} 0%, ${color} 100%)`,
            boxShadow: `0 0 30px ${hexAlpha(color, 0.7)}`,
          }}
        />
      </div>
    </div>
  );
};

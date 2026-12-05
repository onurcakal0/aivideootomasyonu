import React from "react";
import {
  AbsoluteFill,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import type { DataReportScene as DataReportSceneType } from "../types/episode";
import { requireLineTiming } from "../types/episode";
import { Backdrop } from "../components/Backdrop";
import { StatTile, ProgressBar } from "../components/StatTile";
import { hexAlpha } from "../theme";
import { useThemePreset } from "../themes/ThemeContext";
import { uiToneColor } from "../themes/themePresets";

type Props = { scene: DataReportSceneType };

/**
 * Reveal schedule for N items: anchored to the spoken line start frames
 * when there are lines, otherwise spread evenly across the scene.
 */
const revealFrames = (
  scene: DataReportSceneType,
  count: number,
  totalFrames: number,
  offset: number,
): number[] => {
  const lineStarts = scene.lines.map(
    (line) => requireLineTiming(line).startFrame,
  );
  return new Array(count).fill(0).map((_, i) => {
    const fromLine = lineStarts[i];
    if (fromLine !== undefined) return fromLine + offset;
    const last = lineStarts[lineStarts.length - 1] ?? 0;
    // kısa Reels sahnelerinde sıralı giriş sona yetişmeli
    const step = Math.max(8, Math.floor((totalFrames - last) / (count + 2)));
    return last + step * (i - lineStarts.length + 1) + offset;
  });
};

/** Statistic cards, a progress bar and list items landing in sequence. */
export const DataReportScene: React.FC<Props> = ({ scene }) => {
  const frame = useCurrentFrame();
  const preset = useThemePreset();
  const theme = preset.ui;
  const { fps, width, height, ...video } = useVideoConfig();
  const durationInFrames = scene.durationInFrames ?? video.durationInFrames;
  // 9:16'da rapor bloğu üstte sıkışmasın: dikeyde ortala ve büyüt
  const portrait = height > width;

  const titleIn = spring({
    frame,
    fps,
    config: { damping: 200, stiffness: 170, mass: 0.8 },
  });

  const statFrames = revealFrames(scene, scene.stats.length, durationInFrames, 2);
  const barFrame =
    (statFrames[statFrames.length - 1] ?? 0) + (scene.stats.length ? 9 : 6);
  const bulletFrames = scene.bullets.map(
    (_, i) => barFrame + (scene.progress ? 11 : 0) + i * 8,
  );

  return (
    <Backdrop glow={theme.accent.orange} gridOpacity={0.75}>
      <AbsoluteFill
        style={{
          padding: portrait ? "150px 70px 380px" : "170px 120px 200px",
          display: "flex",
          flexDirection: "column",
          justifyContent: portrait ? "center" : "flex-start",
          gap: portrait ? 64 : 46,
        }}
      >
        <div
          style={{
            opacity: titleIn,
            transform: `translateY(${(1 - titleIn) * -20}px)`,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 18,
              marginBottom: 12,
            }}
          >
            <div
              style={{
                width: 46,
                height: 4,
                background: uiToneColor(theme, "warning"),
                boxShadow: `0 0 20px ${hexAlpha(theme.accent.orange, 0.8)}`,
              }}
            />
            <span
              style={{
                fontFamily: theme.font.mono,
                fontSize: 24,
                letterSpacing: 5,
                textTransform: "uppercase",
                color: theme.text.muted,
              }}
            >
              Rapor
            </span>
          </div>
          <div
            style={{
              fontFamily: preset.displayFont,
              fontSize: 84,
              fontWeight: 800,
              letterSpacing: -2,
              lineHeight: 1.05,
              color: theme.text.primary,
            }}
          >
            {scene.title}
          </div>
          {scene.subtitle ? (
            <div
              style={{
                marginTop: 14,
                fontFamily: theme.font.sans,
                fontSize: 34,
                color: theme.text.secondary,
              }}
            >
              {scene.subtitle}
            </div>
          ) : null}
        </div>

        {scene.stats.length > 0 ? (
          <div style={{ display: "flex", gap: 26 }}>
            {scene.stats.map((stat, i) => (
              <StatTile
                key={`${stat.label}-${i}`}
                stat={stat}
                localFrame={frame - (statFrames[i] ?? 0)}
              />
            ))}
          </div>
        ) : null}

        {scene.progress ? (
          <ProgressBar
            label={scene.progress.label}
            percent={scene.progress.percent}
            tone={scene.progress.tone}
            localFrame={frame - barFrame}
          />
        ) : null}

        {scene.bullets.length > 0 ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            {scene.bullets.map((bullet, i) => {
              const enter = spring({
                frame: frame - (bulletFrames[i] ?? 0),
                fps,
                config: { damping: 200, stiffness: 200, mass: 0.7 },
              });
              return (
                <div
                  key={`${i}-${bullet}`}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 20,
                    opacity: enter,
                    transform: `translateX(${(1 - enter) * -28}px)`,
                  }}
                >
                  <span
                    style={{
                      width: 12,
                      height: 12,
                      borderRadius: 999,
                      background: theme.accent.green,
                      boxShadow: `0 0 16px ${hexAlpha(theme.accent.green, 0.9)}`,
                      flexShrink: 0,
                    }}
                  />
                  <span
                    style={{
                      fontFamily: theme.font.sans,
                      fontSize: 36,
                      color: theme.text.primary,
                      fontWeight: 500,
                    }}
                  >
                    {bullet}
                  </span>
                </div>
              );
            })}
          </div>
        ) : null}
      </AbsoluteFill>
    </Backdrop>
  );
};

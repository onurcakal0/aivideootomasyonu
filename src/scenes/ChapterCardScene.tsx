import React from "react";
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import type { ChapterCardScene as ChapterCardSceneType } from "../types/episode";
import { Backdrop } from "../components/Backdrop";
import { hexAlpha } from "../theme";
import { useThemePreset } from "../themes/ThemeContext";
import { uiToneColor } from "../themes/themePresets";

type Props = { scene: ChapterCardSceneType };

/**
 * High-contrast typographic interstitial. Words rise out of a mask,
 * a rule line wipes across, nothing fades lazily.
 */
export const ChapterCardScene: React.FC<Props> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const preset = useThemePreset();
  const theme = preset.ui;
  const color = uiToneColor(theme, scene.tone);
  const words = scene.title.split(" ");

  const outro = interpolate(
    frame,
    [durationInFrames - 12, durationInFrames - 2],
    [1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );

  const kickerIn = spring({
    frame,
    fps,
    config: { damping: 200, stiffness: 180, mass: 0.7 },
  });

  const rule = spring({
    frame: frame - 8,
    fps,
    config: { damping: 200, stiffness: 90, mass: 1 },
  });

  const subtitleIn = spring({
    frame: frame - 16 - words.length * 3,
    fps,
    config: { damping: 200, stiffness: 160, mass: 0.8 },
  });

  return (
    <Backdrop glow={color} gridOpacity={0.5}>
      <AbsoluteFill
        style={{
          justifyContent: "center",
          alignItems: "center",
          opacity: outro,
          padding: "0 160px",
        }}
      >
        {scene.kicker ? (
          <div
            style={{
              fontFamily: theme.font.mono,
              fontSize: 30,
              letterSpacing: 10,
              textTransform: "uppercase",
              color,
              opacity: kickerIn * 0.95,
              transform: `translateY(${(1 - kickerIn) * -16}px)`,
              marginBottom: 34,
            }}
          >
            {scene.kicker}
          </div>
        ) : null}

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "center",
            gap: "0 26px",
          }}
        >
          {words.map((word, i) => {
            const wordIn = spring({
              frame: frame - 6 - i * 3,
              fps,
              config: { damping: 200, stiffness: 150, mass: 0.8 },
            });
            return (
              <div
                key={`${i}-${word}`}
                style={{ overflow: "hidden", paddingBottom: 14 }}
              >
                <div
                  style={{
                    fontFamily: preset.displayFont,
                    fontSize: 150,
                    fontWeight: 800,
                    lineHeight: 1.02,
                    letterSpacing: -4,
                    color: theme.text.primary,
                    transform: `translateY(${(1 - wordIn) * 150}px)`,
                  }}
                >
                  {word}
                </div>
              </div>
            );
          })}
        </div>

        <div
          style={{
            marginTop: 40,
            height: 4,
            width: 560 * rule,
            background: `linear-gradient(90deg, ${hexAlpha(
              color,
              0,
            )} 0%, ${color} 50%, ${hexAlpha(color, 0)} 100%)`,
            boxShadow: `0 0 28px ${hexAlpha(color, 0.8)}`,
          }}
        />

        {scene.subtitle ? (
          <div
            style={{
              marginTop: 38,
              maxWidth: 1280,
              textAlign: "center",
              fontFamily: theme.font.sans,
              fontSize: 42,
              lineHeight: 1.45,
              color: theme.text.secondary,
              opacity: subtitleIn,
              transform: `translateY(${(1 - subtitleIn) * 18}px)`,
            }}
          >
            {scene.subtitle}
          </div>
        ) : null}
      </AbsoluteFill>
    </Backdrop>
  );
};

import React from "react";
import {
  AbsoluteFill,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import type {
  CallPanel,
  Episode,
  SplitCallScene as SplitCallSceneType,
} from "../types/episode";
import { findSpeaker } from "../types/episode";
import { Backdrop } from "../components/Backdrop";
import { GlassPanel } from "../components/GlassPanel";
import { VectorCharacter } from "../components/VectorCharacter";
import { Waveform } from "../components/Waveform";
import { activeLineAt } from "../components/timeline";
import { theme, toneColor, hexAlpha } from "../theme";

type Props = { scene: SplitCallSceneType; episode: Episode };

const Panel: React.FC<{
  panel: CallPanel;
  episode: Episode;
  speaking: boolean;
  index: number;
  delay: number;
}> = ({ panel, episode, speaking, index, delay }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const speaker = findSpeaker(episode, panel.speaker);
  const tone = speaker?.tone ?? "neutral";
  const color = toneColor(tone === "neutral" ? "accent" : tone);

  const enter = spring({
    frame: frame - delay,
    fps,
    config: { damping: 200, stiffness: 150, mass: 0.9 },
  });

  const initials =
    panel.initials ??
    (speaker?.name ?? panel.speaker)
      .split(" ")
      .map((w) => w.charAt(0))
      .join("")
      .slice(0, 2)
      .toUpperCase();

  return (
    <GlassPanel
      style={{
        flex: 1,
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "flex-end",
        opacity: enter,
        transform: `translateY(${(1 - enter) * 40}px)`,
        border: `2px solid ${
          speaking ? hexAlpha(color, 0.75) : theme.glass.borderColor
        }`,
        boxShadow: speaking
          ? `0 0 70px -10px ${hexAlpha(color, 0.5)}, ${theme.shadow.card}`
          : theme.shadow.card,
      }}
    >
      {panel.camera === "on" ? (
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "center",
            background: `radial-gradient(600px 400px at 50% 80%, ${hexAlpha(
              color,
              0.14,
            )} 0%, rgba(0,0,0,0) 70%)`,
          }}
        >
          {panel.character ? (
            <VectorCharacter
              character={panel.character}
              speaking={speaking}
              seed={index + 3}
              size={520}
            />
          ) : null}
        </div>
      ) : (
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 46,
          }}
        >
          <div
            style={{
              width: 220,
              height: 220,
              borderRadius: 999,
              background: hexAlpha(color, 0.14),
              border: `2px solid ${hexAlpha(color, 0.35)}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: theme.font.sans,
              fontSize: 84,
              fontWeight: 700,
              color,
              letterSpacing: 2,
            }}
          >
            {initials}
          </div>
          <Waveform
            active={speaking}
            color={color}
            width={460}
            height={120}
            bars={30}
            seed={index + 3}
          />
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              fontFamily: theme.font.mono,
              fontSize: 22,
              letterSpacing: 2,
              textTransform: "uppercase",
              color: theme.text.muted,
            }}
          >
            <span style={{ fontSize: 26 }}>⃠</span> Kamera kapalı
          </div>
        </div>
      )}

      {/* name plate */}
      <div
        style={{
          position: "absolute",
          left: 28,
          bottom: 28,
          display: "flex",
          alignItems: "center",
          gap: 14,
          padding: "12px 22px",
          borderRadius: theme.radius.pill,
          background: "rgba(10,10,12,0.78)",
          border: `1px solid ${hexAlpha(color, 0.3)}`,
          backdropFilter: "blur(10px)",
        }}
      >
        <span
          style={{
            width: 10,
            height: 10,
            borderRadius: 999,
            background: speaking ? color : "rgba(255,255,255,0.22)",
            boxShadow: speaking ? `0 0 14px ${color}` : undefined,
          }}
        />
        <span
          style={{
            fontFamily: theme.font.sans,
            fontSize: 26,
            fontWeight: 600,
            color: theme.text.primary,
          }}
        >
          {panel.label ?? speaker?.name ?? panel.speaker}
        </span>
      </div>

      {panel.badge ? (
        <div
          style={{
            position: "absolute",
            right: 28,
            top: 28,
            padding: "10px 20px",
            borderRadius: theme.radius.pill,
            background: hexAlpha(color, 0.16),
            border: `1px solid ${hexAlpha(color, 0.38)}`,
            color,
            fontFamily: theme.font.mono,
            fontSize: 20,
            letterSpacing: 2,
            textTransform: "uppercase",
          }}
        >
          {panel.badge}
        </div>
      ) : null}
    </GlassPanel>
  );
};

/** Two-up video-call UI: one camera on, one camera off with a live waveform. */
export const SplitCallScene: React.FC<Props> = ({ scene, episode }) => {
  const frame = useCurrentFrame();
  const active = activeLineAt(scene.lines, frame);
  const activeSpeaker = active?.speaking ? active.line.speaker : undefined;
  const [left, right] = scene.panels;

  return (
    <Backdrop glow={theme.accent.violet} gridOpacity={0.6}>
      <AbsoluteFill
        style={{
          padding: "150px 80px 190px",
          display: "flex",
          flexDirection: "column",
          gap: 26,
        }}
      >
        {scene.title ? (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "0 10px",
            }}
          >
            <div
              style={{
                fontFamily: theme.font.sans,
                fontSize: 38,
                fontWeight: 700,
                color: theme.text.primary,
              }}
            >
              {scene.title}
            </div>
            {scene.meetingCode ? (
              <div
                style={{
                  fontFamily: theme.font.mono,
                  fontSize: 24,
                  letterSpacing: 3,
                  color: theme.text.muted,
                }}
              >
                {scene.meetingCode}
              </div>
            ) : null}
          </div>
        ) : null}

        <div style={{ flex: 1, display: "flex", gap: 30 }}>
          <Panel
            panel={left}
            episode={episode}
            speaking={activeSpeaker === left.speaker}
            index={0}
            delay={0}
          />
          <Panel
            panel={right}
            episode={episode}
            speaking={activeSpeaker === right.speaker}
            index={1}
            delay={5}
          />
        </div>
      </AbsoluteFill>
    </Backdrop>
  );
};

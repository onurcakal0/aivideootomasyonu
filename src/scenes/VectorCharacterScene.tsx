import React from "react";
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import type {
  Episode,
  VectorCharacterScene as VectorCharacterSceneType,
} from "../types/episode";
import { findSpeaker } from "../types/episode";
import { Backdrop } from "../components/Backdrop";
import { VectorCharacter } from "../components/VectorCharacter";
import { Waveform } from "../components/Waveform";
import { activeLineAt, voiceEnergy } from "../components/timeline";
import { theme, toneColor, hexAlpha } from "../theme";

type Props = { scene: VectorCharacterSceneType; episode: Episode };

const ENV_GLOW: Record<VectorCharacterSceneType["environment"], string> = {
  room: "#8B5CF6",
  office: "#F97316",
  night: "#3B82F6",
  void: "#FF5A5F",
};

/** Desk, monitor, window — simple geometry, never busy. */
const Environment: React.FC<{
  environment: VectorCharacterSceneType["environment"];
  monitorText?: string;
  energy: number;
}> = ({ environment, monitorText, energy }) => {
  if (environment === "void") return null;
  const glow = ENV_GLOW[environment];

  return (
    <AbsoluteFill>
      {/* window */}
      {environment !== "office" ? (
        <div
          style={{
            position: "absolute",
            left: 150,
            top: 150,
            width: 330,
            height: 420,
            borderRadius: 18,
            border: "2px solid rgba(255,255,255,0.09)",
            background:
              environment === "night"
                ? "linear-gradient(180deg, rgba(59,130,246,0.14), rgba(12,12,14,0.9))"
                : "linear-gradient(180deg, rgba(249,115,22,0.10), rgba(12,12,14,0.9))",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              position: "absolute",
              left: "50%",
              top: 0,
              bottom: 0,
              width: 2,
              background: "rgba(255,255,255,0.07)",
            }}
          />
          <div
            style={{
              position: "absolute",
              top: "50%",
              left: 0,
              right: 0,
              height: 2,
              background: "rgba(255,255,255,0.07)",
            }}
          />
          {environment === "night"
            ? new Array(14).fill(0).map((_, i) => (
                <div
                  key={i}
                  style={{
                    position: "absolute",
                    left: 18 + ((i * 53) % 290),
                    top: 230 + ((i * 37) % 170),
                    width: 10,
                    height: 16,
                    background: "rgba(255,214,120,0.5)",
                    borderRadius: 2,
                  }}
                />
              ))
            : null}
        </div>
      ) : null}

      {/* desk */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: 190,
          background:
            "linear-gradient(180deg, rgba(32,32,36,0.95) 0%, rgba(14,14,16,1) 100%)",
          borderTop: "1px solid rgba(255,255,255,0.07)",
        }}
      />

      {/* monitor on the right, washing the scene in light */}
      <div
        style={{
          position: "absolute",
          right: 160,
          bottom: 190,
          width: 460,
          height: 300,
          borderRadius: 14,
          border: "2px solid rgba(255,255,255,0.1)",
          background: hexAlpha(glow, 0.08 + energy * 0.08),
          boxShadow: `0 0 ${90 + energy * 70}px ${hexAlpha(
            glow,
            0.22 + energy * 0.2,
          )}`,
          padding: 26,
          overflow: "hidden",
        }}
      >
        {monitorText ? (
          <pre
            style={{
              margin: 0,
              fontFamily: theme.font.mono,
              fontSize: 22,
              lineHeight: 1.6,
              color: hexAlpha(glow, 0.9),
              whiteSpace: "pre-wrap",
            }}
          >
            {monitorText}
          </pre>
        ) : (
          new Array(7).fill(0).map((_, i) => (
            <div
              key={i}
              style={{
                height: 12,
                marginBottom: 14,
                borderRadius: 999,
                width: `${45 + ((i * 29) % 50)}%`,
                background: hexAlpha(glow, 0.3),
              }}
            />
          ))
        )}
      </div>
      {/* monitor stand */}
      <div
        style={{
          position: "absolute",
          right: 365,
          bottom: 178,
          width: 50,
          height: 16,
          background: "rgba(255,255,255,0.08)",
          borderRadius: 4,
        }}
      />
    </AbsoluteFill>
  );
};

/**
 * A character talking in a simple environment. The mouth, the cheek light
 * and the monitor glow all react to the live voice energy.
 */
export const VectorCharacterScene: React.FC<Props> = ({ scene, episode }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const active = activeLineAt(scene.lines, frame);

  const activeSpeakerId = active?.line.speaker;
  // With an explicit speakerMap, an unlisted speaker (a narrator, say) talks
  // without moving anyone's mouth. Without one, the first character speaks.
  const activeIndex = !activeSpeakerId
    ? -1
    : scene.speakerMap
      ? (scene.speakerMap[activeSpeakerId] ?? -1)
      : 0;

  const speaker = activeSpeakerId
    ? findSpeaker(episode, activeSpeakerId)
    : undefined;
  const tone = speaker?.tone ?? "neutral";
  const energy = voiceEnergy(frame, Boolean(active?.speaking), activeIndex + 1);

  const captionIn = spring({
    frame: frame - 10,
    fps,
    config: { damping: 200, stiffness: 160, mass: 0.8 },
  });

  return (
    <Backdrop glow={ENV_GLOW[scene.environment]}>
      <Environment
        environment={scene.environment}
        monitorText={scene.monitorText}
        energy={energy}
      />

      <AbsoluteFill
        style={{
          justifyContent: "flex-end",
          alignItems: "center",
          paddingBottom: 92,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "center",
            gap: 40,
          }}
        >
          {scene.characters.map((character, i) => (
            <VectorCharacter
              key={`char-${i}`}
              character={character}
              speaking={Boolean(active?.speaking) && activeIndex === i}
              seed={i + 1}
              size={560}
            />
          ))}
        </div>
      </AbsoluteFill>

      {/* name tag + live waveform for whoever is talking */}
      {speaker ? (
        <div
          style={{
            position: "absolute",
            left: 150,
            bottom: 300,
            display: "flex",
            flexDirection: "column",
            gap: 14,
            opacity: interpolate(energy, [0, 0.15], [0.45, 1], {
              extrapolateRight: "clamp",
            }),
          }}
        >
          <Waveform
            active={Boolean(active?.speaking)}
            color={toneColor(tone === "neutral" ? "accent" : tone)}
            width={330}
            height={62}
            bars={22}
            seed={activeIndex + 1}
          />
        </div>
      ) : null}

      {scene.caption ? (
        <div
          style={{
            position: "absolute",
            top: 190,
            left: 0,
            right: 0,
            textAlign: "center",
            fontFamily: theme.font.sans,
            fontSize: 40,
            fontWeight: 600,
            color: theme.text.secondary,
            opacity: captionIn,
            transform: `translateY(${(1 - captionIn) * -14}px)`,
          }}
        >
          {scene.caption}
        </div>
      ) : null}
    </Backdrop>
  );
};

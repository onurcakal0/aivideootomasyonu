import React from "react";
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type {
  CinematicLocationScene as CinematicLocationSceneType,
  Episode,
} from "../types/episode";
import { findSpeaker } from "../types/episode";
import { ENVIRONMENTS } from "../environments";
import { stageMetrics } from "../components/EnvironmentStage";
import { VectorCharacter } from "../components/VectorCharacter";
import { FloatingUiLayer } from "../components/FloatingUiLayer";
import { activeLineAt } from "../components/timeline";
import { useThemePreset } from "../themes/ThemeContext";
import { uiToneColor } from "../themes/themePresets";
import { CastStage } from "../components/CastStage";

type Props = { scene: CinematicLocationSceneType; episode: Episode };

/**
 * Sinematik mekân sahnesi: bir ortam, içine doğru perspektifle oturtulmuş bir
 * karakter ve isteğe bağlı olarak üstte yüzen cam efektli UI parçaları.
 *
 * Karakter, mekânın kendi `characterAnchor` noktasına ayaklarından oturur;
 * havada asılı kalmaz.
 */
export const CinematicLocationScene: React.FC<Props> = ({ scene, episode }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const preset = useThemePreset();
  const theme = preset.ui;

  const module = ENVIRONMENTS[scene.location];
  const Environment = module.Component;

  const pose = scene.characterPose ?? scene.character?.pose ?? "standing";
  const anchor =
    scene.characterAnchor ?? module.anchor(pose, scene.locationVariant);

  const active = activeLineAt(scene.lines, frame);
  const speaking =
    Boolean(active?.speaking) &&
    (!scene.speakerId || active?.line.speaker === scene.speakerId);

  const speaker = active ? findSpeaker(episode, active.line.speaker) : undefined;

  const headlineIn = spring({
    frame: frame - 8,
    fps,
    config: { damping: 200, stiffness: 170, mass: 0.8 },
  });

  // 9:16'da kırpma penceresini karakterin çapasına ortala, yoksa yandaki
  // odak noktaları çerçeve dışında kalır. Ölçek EnvironmentStage ile ortak.
  const portrait = height > width;
  const focusX = portrait ? (scene.focusX ?? anchor.x) : undefined;
  const { scale: stageScale } = stageMetrics(width, height, focusX);

  return (
    <AbsoluteFill>
      {scene.characters || scene.crowd ? (
        <CastStage
          location={scene.location}
          variant={scene.locationVariant}
          timeOfDay={scene.timeOfDay ?? "night"}
          atmosphere={scene.atmosphere ?? "none"}
          cameraMove={scene.cameraMove ?? "slow_zoom_in"}
          characters={scene.characters}
          crowd={scene.crowd}
          focusX={scene.focusX}
          lines={scene.lines}
        />
      ) : (
      <Environment
        timeOfDay={scene.timeOfDay ?? "night"}
        atmosphere={scene.atmosphere ?? "none"}
        cameraMove={scene.cameraMove ?? "slow_zoom_in"}
        variant={scene.locationVariant}
        focusX={focusX}
      >
        {scene.character ? (
          <div
            style={{
              position: "absolute",
              // koordinatlar sahne dikdörtgenine göre: EnvironmentStage
              // katmanları zaten 1920×1080'lik kutuya yerleştiriyor
              left: anchor.x * stageScale,
              top: anchor.y * stageScale,
              // ayaklar çapa noktasına basar
              transform: "translate(-50%, -100%)",
            }}
          >
            <VectorCharacter
              character={scene.character}
              speaking={speaking}
              pose={pose}
              opacity={scene.characterOpacity ?? 1}
              seed={4}
              size={560 * anchor.scale * stageScale}
            />
          </div>
        ) : null}
      </Environment>
      )}

      {scene.headline ? (
        <div
          style={{
            position: "absolute",
            top: "13%",
            left: 0,
            right: 0,
            textAlign: "center",
            padding: "0 8%",
            fontFamily: theme.font.sans,
            fontSize: 46,
            fontWeight: 700,
            letterSpacing: -0.5,
            color: theme.text.primary,
            textShadow: preset.dark ? "0 6px 40px rgba(0,0,0,0.9)" : `0 2px 18px ${preset.band}`,
            opacity: headlineIn,
            transform: `translateY(${(1 - headlineIn) * -16}px)`,
          }}
        >
          <span
            style={{
              borderBottom: `3px solid ${uiToneColor(theme, speaker?.tone ?? "accent")}`,
              paddingBottom: 8,
            }}
          >
            {scene.headline}
          </span>
        </div>
      ) : null}

      {scene.floatingUi && scene.floatingUi.length > 0 ? (
        <FloatingUiLayer items={scene.floatingUi} lines={scene.lines} episode={episode} />
      ) : null}
    </AbsoluteFill>
  );
};

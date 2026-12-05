import React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame, interpolate } from "remotion";
import { ENVIRONMENTS } from "../environments";
import type {
  Atmosphere,
  CameraMove,
  TimeOfDay,
} from "../environments/lighting";
import { STAGE_WIDTH, STAGE_HEIGHT } from "../environments/lighting";
import { VectorCharacter } from "../components/VectorCharacter";
import type { CharacterDef, CharacterPose, LocationId } from "../types/episode";
import { theme, hexAlpha } from "../theme";

export const SHOWCASE_SHOT_FRAMES = 90; // 3 saniye

type Shot = {
  location: LocationId;
  variant?: string;
  timeOfDay: TimeOfDay;
  atmosphere: Atmosphere;
  cameraMove: CameraMove;
  pose: CharacterPose;
  label: string;
};

/** Her mekânı farklı bir saat, hava ve kamera hareketiyle gösterir. */
export const SHOWCASE_SHOTS: Shot[] = [
  {
    location: "CitySkyline",
    timeOfDay: "night",
    atmosphere: "city_fog",
    cameraMove: "slow_zoom_in",
    pose: "standing",
    label: "Şehir Silueti · gece · sis",
  },
  {
    location: "Street",
    timeOfDay: "night",
    atmosphere: "rain",
    cameraMove: "pan_right",
    pose: "walking",
    label: "Sokak · gece · yağmur",
  },
  {
    location: "HomeExterior",
    timeOfDay: "sunset",
    atmosphere: "none",
    cameraMove: "dramatic_push",
    pose: "standing",
    label: "Ev Dışı · gün batımı",
  },
  {
    location: "Bedroom",
    timeOfDay: "night",
    atmosphere: "screen_glow",
    cameraMove: "slow_zoom_in",
    pose: "sleeping",
    label: "Yatak Odası · gece",
  },
  {
    location: "LivingRoom",
    timeOfDay: "sunset",
    atmosphere: "dust_motes",
    cameraMove: "pan_left",
    pose: "holding_phone",
    label: "Oturma Odası · gün batımı · toz",
  },
  {
    location: "Office",
    timeOfDay: "sunset",
    atmosphere: "screen_glow",
    cameraMove: "slow_zoom_in",
    pose: "sitting_desk",
    label: "Ofis · gün batımı · ekran ışığı",
  },
  {
    location: "School",
    variant: "classroom",
    timeOfDay: "morning",
    atmosphere: "dust_motes",
    cameraMove: "slow_zoom_out",
    pose: "standing",
    label: "Sınıf · sabah · toz zerrecikleri",
  },
  {
    location: "TransitCafe",
    variant: "commute",
    timeOfDay: "night",
    atmosphere: "none",
    cameraMove: "static",
    pose: "sitting_bed",
    label: "Metro · gece",
  },
];

const DEMO_CHARACTER: CharacterDef = {
  name: "Demo",
  skin: "#E8C4A2",
  hair: "#1F2937",
  shirt: "#8B5CF6",
  accent: "#FF5A5F",
  mood: "neutral",
  glasses: true,
  offsetX: 0,
  scale: 1,
};

const ShotLabel: React.FC<{ text: string; index: number }> = ({
  text,
  index,
}) => {
  const frame = useCurrentFrame();
  const enter = interpolate(frame, [0, 10], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const exit = interpolate(
    frame,
    [SHOWCASE_SHOT_FRAMES - 10, SHOWCASE_SHOT_FRAMES],
    [1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );
  return (
    <div
      style={{
        position: "absolute",
        left: 64,
        bottom: 60,
        display: "flex",
        alignItems: "center",
        gap: 18,
        padding: "16px 28px",
        borderRadius: theme.radius.pill,
        background: "rgba(10,10,12,0.82)",
        border: `1px solid ${hexAlpha(theme.accent.violet, 0.3)}`,
        backdropFilter: "blur(14px)",
        opacity: enter * exit,
        transform: `translateY(${(1 - enter) * 14}px)`,
      }}
    >
      <span
        style={{
          fontFamily: theme.font.mono,
          fontSize: 24,
          color: theme.accent.coral,
        }}
      >
        {String(index + 1).padStart(2, "0")}
      </span>
      <span
        style={{
          fontFamily: theme.font.sans,
          fontSize: 30,
          fontWeight: 600,
          color: theme.text.primary,
        }}
      >
        {text}
      </span>
    </div>
  );
};

const Shot: React.FC<{ shot: Shot; index: number; width: number; height: number }> = ({
  shot,
  index,
  width,
  height,
}) => {
  const module = ENVIRONMENTS[shot.location];
  const Environment = module.Component;
  const anchor = module.anchor(shot.pose, shot.variant);

  const stageScale = Math.max(width / STAGE_WIDTH, height / STAGE_HEIGHT);
  const offsetX = (width - STAGE_WIDTH * stageScale) / 2;
  const offsetY = (height - STAGE_HEIGHT * stageScale) / 2;

  return (
    <AbsoluteFill>
      <Environment
        timeOfDay={shot.timeOfDay}
        atmosphere={shot.atmosphere}
        cameraMove={shot.cameraMove}
        variant={shot.variant}
      >
        <div
          style={{
            position: "absolute",
            left: offsetX + anchor.x * stageScale,
            top: offsetY + anchor.y * stageScale,
            transform: "translate(-50%, -100%)",
          }}
        >
          <VectorCharacter
            character={DEMO_CHARACTER}
            speaking={index % 2 === 0}
            pose={shot.pose}
            seed={index + 2}
            size={560 * anchor.scale * stageScale}
          />
        </div>
      </Environment>
      <ShotLabel text={shot.label} index={index} />
    </AbsoluteFill>
  );
};

/**
 * Sekiz mekânın tamamını farklı saat, atmosfer ve kamera hareketleriyle
 * üçer saniye gösteren vitrin. Remotion Studio'da hepsini tek seferde
 * izlemek için.
 */
export const EnvironmentShowcase: React.FC<{
  width?: number;
  height?: number;
}> = ({ width = STAGE_WIDTH, height = STAGE_HEIGHT }) => (
  <AbsoluteFill style={{ backgroundColor: "#0E1015" }}>
    {SHOWCASE_SHOTS.map((shot, i) => (
      <Sequence
        key={`${shot.location}-${shot.variant ?? ""}`}
        from={i * SHOWCASE_SHOT_FRAMES}
        durationInFrames={SHOWCASE_SHOT_FRAMES}
        name={`${shot.location}${shot.variant ? ` · ${shot.variant}` : ""}`}
      >
        <Shot shot={shot} index={i} width={width} height={height} />
      </Sequence>
    ))}
  </AbsoluteFill>
);

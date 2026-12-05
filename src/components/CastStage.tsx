import React from "react";
import type { CastMember, Line, LocationId } from "../types/episode";
import { ENVIRONMENTS } from "../environments";
import type { Atmosphere, CameraMove, TimeOfDay } from "../environments/lighting";
import { stageMetrics, useStageViewport, ZoomOriginContext } from "./EnvironmentStage";
import { CHAR_H, Crowd, ProceduralCharacter } from "./ProceduralCharacter";
import { activeLineAt } from "./timeline";
import { useCurrentFrame } from "remotion";

export type CastShot = {
  location: LocationId;
  variant?: string;
  timeOfDay?: TimeOfDay;
  atmosphere?: Atmosphere;
  cameraMove?: CameraMove;
  characters?: CastMember[];
  crowd?: number;
  focusX?: number;
};

type Props = CastShot & {
  lines?: Line[];
  /** Figür boyu çarpanı (paneller için). */
  characterScale?: number;
};

/**
 * Bir mekân + 0–3 prosedürel karakter + isteğe bağlı kalabalık. Bütün çoklu
 * karakterli sahne şablonları bunu kullanır.
 */
export const CastStage: React.FC<Props> = ({
  location,
  variant,
  timeOfDay = "day",
  atmosphere = "none",
  cameraMove = "slow_zoom_in",
  characters = [],
  crowd = 0,
  focusX,
  lines = [],
  characterScale = 1,
}) => {
  const frame = useCurrentFrame();
  const { width, height, cover } = useStageViewport();
  const module = ENVIRONMENTS[location];
  const Environment = module.Component;
  const anchor = module.anchor("standing", variant);

  const portrait = !cover && height > width;
  const cropped = portrait || cover;
  const wanted = focusX ?? anchor.x;
  const probe = stageMetrics(width, height, cropped ? wanted : undefined, cover);
  const visible = Math.min(1920, width / probe.scale);
  const spread = Math.min(330, visible * 0.27);
  // tüm genişlik görünüyorsa kadro ortaya yakın durur; kenardaki figür kesilmesin
  const margin = visible > 1800 ? 430 : 160;
  const centerX = Math.max(spread + margin, Math.min(1920 - spread - margin, wanted));
  const focus = cropped ? centerX : undefined;
  const { scale } = stageMetrics(width, height, focus, cover);

  const slot = {
    left: { x: -spread, y: 0, size: 1 },
    center: { x: 0, y: 6, size: 1 },
    right: { x: spread, y: 0, size: 1 },
    far: { x: spread * 0.3, y: -120, size: 0.58 },
  } as const;

  // dikeyde alt bant geçişi sahnenin son %9'unu yutar; ayaklar onun üstünde kalsın
  const ground = Math.min(anchor.y, portrait ? 968 : 1030);
  const active = activeLineAt(lines, frame);
  const ordered = [...characters].sort(
    (a, b) => Number(b.position === "far") - Number(a.position === "far"),
  );

  return (
    <ZoomOriginContext.Provider value={cropped ? (centerX / 1920) * 100 : 50}>
    <Environment
      timeOfDay={timeOfDay}
      atmosphere={atmosphere}
      cameraMove={cameraMove}
      variant={variant}
      focusX={focus}
    >
      {crowd > 0 ? <Crowd count={crowd} groundY={ground} centerX={centerX} scale={scale} /> : null}
      {ordered.map((member, i) => {
        const s = slot[member.position];
        const config = {
          ...member.config,
          pose: member.pose ?? member.config.pose,
          expression: member.expression ?? member.config.expression,
        };
        return (
          <div
            key={`${config.id}-${i}`}
            style={{
              position: "absolute",
              left: (centerX + s.x) * scale,
              top: (ground + s.y) * scale,
              transform: "translate(-50%, -100%)",
            }}
          >
            <ProceduralCharacter
              config={config}
              facing={member.facing}
              speaking={Boolean(active?.speaking) && active?.line.speaker === (member.speakerId ?? config.id)}
              opacity={member.opacity ?? 1}
              seed={config.id.length + i * 7}
              height={CHAR_H * 0.98 * anchor.scale * s.size * characterScale * scale}
            />
          </div>
        );
      })}
    </Environment>
    </ZoomOriginContext.Provider>
  );
};

import React from "react";
import { EnvironmentStage } from "../components/EnvironmentStage";
import { Glow, LightCone, Plate } from "./parts";
import { useWorld } from "./useWorld";
import { mix } from "../themes/themePresets";
import { hexAlpha } from "../theme";
import type { CharacterAnchor } from "./lighting";
import type { EnvironmentProps } from "./types";

/** Sorgu odası: tek sallanan lamba, masa ve karşılıklı iki sandalye. */
export const InterrogationRoomEnv: React.FC<EnvironmentProps> = ({
  timeOfDay = "night",
  children,
  ...stage
}) => {
  const { frame, c, preset } = useWorld(timeOfDay);
  const swing = Math.sin(frame / 38) * 2.2;
  const wall = mix(c.wall, "#000000", preset.dark ? 0.25 : 0.12);

  return (
    <EnvironmentStage
      {...stage}
      themed
      timeOfDay={timeOfDay}
      backgroundLayer={
        <Plate>
          <rect x={-100} y={-100} width={2120} height={1300} fill={wall} />
          {[230, 460, 690].map((y) => (
            <path key={y} d={`M-100 ${y} H2020`} stroke={c.line} strokeOpacity={0.16} strokeWidth={4} />
          ))}
          {/* tek yönlü ayna */}
          <rect x={620} y={260} width={680} height={290} fill={mix(c.glass, "#000000", 0.45)} stroke={c.metal} strokeWidth={16} />
          <path d="M700 260 l120 0 l-180 290 l-20 0 v-90 Z" fill="#FFFFFF" opacity={0.08} />
        </Plate>
      }
      midgroundLayer={
        <Plate>
          <rect x={-100} y={920} width={2120} height={280} fill={c.floor} />
          {/* iki sandalye */}
          {[590, 1330].map((x, i) => (
            <g key={x} fill={c.metal} stroke={c.line} strokeWidth={4}>
              <rect x={x - 80 + (i ? 120 : 0)} y={560} width={40} height={400} rx={12} />
              <rect x={x - 80} y={810} width={160} height={30} rx={8} />
            </g>
          ))}
          <g transform={`rotate(${swing} 960 -60)`}>
            <path d="M960 -60 V150" stroke={c.line} strokeWidth={8} />
            <path d="M880 215 Q890 140 960 140 Q1030 140 1040 215 Z" fill={c.furniture} stroke={c.line} strokeWidth={5} />
            <ellipse cx={960} cy={217} rx={54} ry={14} fill={c.light} />
            <LightCone x={960} y={217} topWidth={130} bottomWidth={940} height={780} color={c.light} opacity={preset.dark ? 0.34 : 0.55} id="interro" />
            <Glow x={960} y={230} r={190} color={c.light} opacity={0.6} id="interrobulb" />
          </g>
        </Plate>
      }
      midgroundFrontLayer={
        <Plate>
          <ellipse cx={960} cy={1040} rx={430} ry={34} fill={hexAlpha("#000000", 0.3)} />
          <rect x={690} y={832} width={540} height={36} rx={8} fill={c.furnitureAlt} stroke={c.line} strokeWidth={5} />
          <path d="M730 868 V1040 M1190 868 V1040" stroke={c.line} strokeWidth={22} />
          <rect x={905} y={812} width={118} height={22} rx={3} fill={c.paper} stroke={c.line} strokeWidth={3} />
        </Plate>
      }
      foregroundLayer={
        <Plate>
          <path d="M-100 -100 H300 L-100 700 Z M2020 -100 H1620 L2020 700 Z" fill="#000000" opacity={preset.dark ? 0.6 : 0.2} />
        </Plate>
      }
    >
      {children}
    </EnvironmentStage>
  );
};

export const interrogationAnchor = (): CharacterAnchor => ({ x: 960, y: 1025, scale: 0.98 });

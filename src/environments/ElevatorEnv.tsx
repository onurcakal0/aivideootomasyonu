import React from "react";
import { EnvironmentStage } from "../components/EnvironmentStage";
import { Glow, Plate } from "./parts";
import { useWorld } from "./useWorld";
import { mix } from "../themes/themePresets";
import type { CharacterAnchor } from "./lighting";
import type { EnvironmentProps } from "./types";

/** Asansör kabini: aynalı iki kanatlı kapı, sayan kat göstergesi, düğme paneli. */
export const ElevatorEnv: React.FC<EnvironmentProps> = ({
  timeOfDay = "day",
  children,
  ...stage
}) => {
  const { frame, c } = useWorld(timeOfDay);
  const floor = 1 + (Math.floor(frame / 26) % 12);
  const steel = c.metal;

  return (
    <EnvironmentStage
      {...stage}
      themed
      timeOfDay={timeOfDay}
      backgroundLayer={
        <Plate>
          <rect x={-100} y={-100} width={2120} height={1300} fill={c.wallAlt} />
          {/* kapı kasası ve iki aynalı kanat */}
          <rect x={560} y={190} width={800} height={800} fill={mix(steel, "#000000", 0.3)} />
          {[580, 962].map((x, i) => (
            <g key={x}>
              <rect x={x} y={210} width={378} height={780} fill={mix(steel, "#FFFFFF", 0.16)} />
              <path d={`M${x + 40 + i * 30} 210 l90 0 l-120 780 l-90 0 Z`} fill="#FFFFFF" opacity={0.16} />
              <path d={`M${x + 210} 210 l36 0 l-120 780 l-36 0 Z`} fill="#FFFFFF" opacity={0.1} />
              <rect x={x} y={210} width={378} height={780} fill="none" stroke={c.line} strokeOpacity={0.4} strokeWidth={4} />
            </g>
          ))}
          {/* kat göstergesi */}
          <rect x={810} y={98} width={300} height={90} rx={14} fill={c.line} />
          <text x={945} y={166} textAnchor="middle" fontFamily="monospace" fontSize={70} fontWeight={700} fill={c.warm}>
            {String(floor).padStart(2, "0")}
          </text>
          <path d={`M1058 ${160 - ((frame / 3) % 12)} l-22 0 l22 -34 l22 34 Z`} fill={c.warm} />
        </Plate>
      }
      midgroundLayer={
        <Plate>
          <rect x={-100} y={990} width={2120} height={200} fill={c.floor} />
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <path key={i} d={`M${580 + i * 110} 990 L${200 + i * 215} 1180`} stroke={c.floorAlt} strokeWidth={5} />
          ))}
          {/* yan duvarlar perspektifle */}
          <path d="M-100 -100 L430 60 L430 990 L-100 1180 Z" fill={c.wall} />
          <path d="M2020 -100 L1490 60 L1490 990 L2020 1180 Z" fill={c.wall} />
          {/* tutunma barı */}
          <path d="M-60 760 L430 700 M1980 760 L1490 700" stroke={steel} strokeWidth={22} strokeLinecap="round" />
          {/* düğme paneli */}
          <rect x={1376} y={420} width={96} height={330} rx={12} fill={steel} stroke={c.line} strokeWidth={4} />
          {new Array(8).fill(0).map((_, i) => (
            <circle key={i} cx={1402 + (i % 2) * 44} cy={462 + Math.floor(i / 2) * 70} r={15} fill={i === floor % 8 ? c.warm : c.paper} stroke={c.line} strokeWidth={3} />
          ))}
          <rect x={700} y={-20} width={520} height={34} rx={8} fill={c.light} />
          <Glow x={960} y={0} r={560} color={c.light} opacity={0.35} id="elevlamp" />
        </Plate>
      }
    >
      {children}
    </EnvironmentStage>
  );
};

export const elevatorAnchor = (): CharacterAnchor => ({ x: 960, y: 1030, scale: 1.04 });

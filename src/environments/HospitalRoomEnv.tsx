import React from "react";
import { EnvironmentStage } from "../components/EnvironmentStage";
import { Glow, Plate, WallClock, Window } from "./parts";
import { useWorld } from "./useWorld";
import { getLighting, type CharacterAnchor } from "./lighting";
import { mix } from "../themes/themePresets";
import type { EnvironmentProps } from "./types";

/** Nabız çizgisi: soldan sağa akan tekrar eden bir atım. */
const pulse = (x0: number, y: number, w: number, frame: number): string => {
  const points: string[] = [];
  for (let i = 0; i <= w; i += 6) {
    const t = (i + frame * 5) % 130;
    const dy = t < 6 ? -14 : t < 12 ? 44 : t < 18 ? -62 : t < 24 ? 16 : 0;
    points.push(`${x0 + i},${y + dy}`);
  }
  return points.join(" ");
};

/** Hastane: "room" monitörlü oda, "corridor" koridor, "waiting" bekleme salonu. */
export const HospitalRoomEnv: React.FC<EnvironmentProps> = ({
  timeOfDay = "day",
  variant = "room",
  children,
  ...stage
}) => {
  const { frame, c } = useWorld(timeOfDay);
  const lighting = getLighting(timeOfDay);

  return (
    <EnvironmentStage
      {...stage}
      themed
      timeOfDay={timeOfDay}
      backgroundLayer={
        <Plate>
          <rect x={-100} y={-100} width={2120} height={1300} fill={c.wall} />
          <rect x={-100} y={610} width={2120} height={44} fill={c.cool} opacity={0.55} />
          <rect x={-100} y={654} width={2120} height={300} fill={c.wallAlt} />
          {variant === "corridor" ? (
            <>
              {[150, 560, 1180, 1590].map((x, i) => (
                <g key={x}>
                  <rect x={x} y={270} width={220} height={660} fill={c.furnitureAlt} stroke={c.line} strokeWidth={4} />
                  <circle cx={x + 110} cy={410} r={54} fill={c.glass} stroke={c.line} strokeWidth={4} />
                  <text x={x + 110} y={250} textAnchor="middle" fontSize={34} fontWeight={700} fill={c.cool}>{`${204 + i}`}</text>
                </g>
              ))}
              <rect x={800} y={150} width={320} height={80} rx={8} fill={c.alert} />
              <text x={960} y={204} textAnchor="middle" fontSize={44} fontWeight={800} fill="#FFFFFF">ACİL →</text>
            </>
          ) : (
            <>
              <Window x={150} y={170} w={430} h={360} lighting={lighting} id="hosp" frame={frame} />
              <WallClock x={960} y={200} r={70} frame={frame} />
              <rect x={1450} y={190} width={210} height={210} rx={20} fill={c.paper} stroke={c.line} strokeWidth={4} />
              <path d="M1533 225 h44 v48 h48 v44 h-48 v48 h-44 v-48 h-48 v-44 h48 Z" fill={c.alert} />
            </>
          )}
        </Plate>
      }
      midgroundLayer={
        <Plate>
          <rect x={-100} y={948} width={2120} height={250} fill={c.floor} />
          <path d="M-100 1010 H2020" stroke={c.floorAlt} strokeWidth={6} />
          {variant === "waiting"
            ? [200, 390, 580, 1180, 1370, 1560].map((x) => (
                <g key={x} fill={c.cool} stroke={c.line} strokeWidth={4}>
                  <rect x={x} y={690} width={160} height={130} rx={22} />
                  <rect x={x - 6} y={830} width={172} height={30} rx={10} />
                  <path d={`M${x + 20} 860 v96 M${x + 140} 860 v96`} stroke={c.metal} strokeWidth={14} />
                </g>
              ))
            : null}
          {variant === "room" ? (
            <g>
              {/* yatak */}
              <rect x={190} y={760} width={520} height={80} rx={18} fill={c.paper} stroke={c.line} strokeWidth={4} />
              <rect x={210} y={712} width={150} height={60} rx={24} fill={c.glass} stroke={c.line} strokeWidth={4} />
              <path d="M180 620 v330 M720 740 v210" stroke={c.metal} strokeWidth={20} strokeLinecap="round" />
              <rect x={400} y={752} width={310} height={92} rx={16} fill={c.cool} opacity={0.8} />
              {/* monitör */}
              <rect x={1300} y={430} width={420} height={270} rx={18} fill="#0C141C" stroke={c.metal} strokeWidth={12} />
              <polyline points={pulse(1322, 560, 376, frame)} fill="none" stroke="#38E08A" strokeWidth={6} strokeLinejoin="round" />
              <text x={1690} y={668} textAnchor="end" fontFamily="monospace" fontSize={46} fontWeight={700} fill="#38E08A">{72 + Math.round(Math.sin(frame / 23) * 4)}</text>
              <Glow x={1510} y={565} r={330} color="#38E08A" opacity={0.12} id="mon" />
              <path d="M1510 712 v238 M1430 950 h160" stroke={c.metal} strokeWidth={18} />
              {/* serum askısı */}
              <path d="M800 380 v570 M760 950 h80 M800 400 h50" stroke={c.metal} strokeWidth={10} />
              <rect x={826} y={410} width={50} height={88} rx={14} fill={c.glass} stroke={c.line} strokeWidth={3} />
              <path d="M851 498 C860 640 760 700 640 770" fill="none" stroke={mix(c.metal, "#FFFFFF", 0.4)} strokeWidth={4} />
              <circle cx={851} cy={470 + ((frame % 30) / 30) * 24} r={5} fill={c.cool} />
            </g>
          ) : null}
        </Plate>
      }
    >
      {children}
    </EnvironmentStage>
  );
};

export const hospitalRoomAnchor = (_pose?: string, variant?: string): CharacterAnchor => ({
  x: variant === "room" || variant === undefined ? 1040 : 960,
  y: 1025,
  scale: 0.98,
});

import React from "react";
import { useCurrentFrame } from "remotion";
import { EnvironmentStage } from "../components/EnvironmentStage";
import { getLighting, type CharacterAnchor } from "./lighting";
import type { EnvironmentProps } from "./types";
import { Glow, Plate, SunShaft, WallClock, Window } from "./parts";
import { noise } from "../components/timeline";
import { hexAlpha, world } from "../theme";

/**
 * Okul. `variant="classroom"` tahta, sıralar ve pencerelerden çapraz düşen
 * gün ışığı huzmeleri; `variant="hallway"` dolap sırası ve derinleşen koridor.
 */
export const SchoolEnv: React.FC<EnvironmentProps> = ({
  timeOfDay = "morning",
  atmosphere = "dust_motes",
  cameraMove = "slow_zoom_in",
  variant = "classroom",
  children,
  focusX,
}) => {
  const frame = useCurrentFrame();
  const lighting = getLighting(timeOfDay);
  const hallway = variant === "hallway";

  if (hallway) {
    return (
      <EnvironmentStage
        timeOfDay={timeOfDay}
        atmosphere={atmosphere}
        cameraMove={cameraMove}
        focusX={focusX}
        backgroundLayer={
          <Plate>
            <rect x={-100} y={-100} width={2120} height={1280} fill={lighting.wall} />
            {/* koridorun sonundaki pencere — kaçış noktası */}
            <rect x={820} y={330} width={280} height={360} rx={6} fill={lighting.skyMid} />
            <rect x={956} y={330} width={10} height={360} fill="#2B313E" />
            <Glow x={960} y={510} r={520} color={lighting.keyLight} opacity={lighting.keyStrength * 0.5} id="hallend" />
            <rect x={760} y={690} width={400} height={16} fill="#232936" />
          </Plate>
        }
        midgroundLayer={
          <Plate>
            {/* perspektifli tavan ve zemin */}
            <path d="M-100 -60 L2020 -60 L1180 300 L740 300 Z" fill="#141821" />
            <path d="M-100 1140 L2020 1140 L1180 700 L740 700 Z" fill={lighting.floor} />
            <path d="M-100 1140 L2020 1140 L1180 700 L740 700 Z" fill={hexAlpha(lighting.keyLight, 0.05)} />

            {/* iki yanda daralan dolap sıraları */}
            {[-1, 1].map((side) =>
              new Array(7).fill(0).map((_, i) => {
                const t = i / 7;
                const near = 1 - t;
                const w = 150 * near + 40;
                const h = 420 * near + 150;
                const cx = side < 0 ? -60 + i * 128 : 1980 - i * 128;
                const y = 700 - h * 0.52;
                return (
                  <g key={`${side}-${i}`}>
                    <rect x={side < 0 ? cx : cx - w} y={y} width={w} height={h} fill={i % 2 ? "#2A3242" : "#243040"} />
                    <rect
                      x={(side < 0 ? cx : cx - w) + 10}
                      y={y + 18}
                      width={w - 20}
                      height={5}
                      fill="#161B24"
                    />
                    <circle cx={(side < 0 ? cx + w - 18 : cx - 18)} cy={y + h * 0.5} r={4} fill="#596277" />
                  </g>
                );
              }),
            )}

            {/* tavan lambaları */}
            {new Array(4).fill(0).map((_, i) => {
              const t = i / 4;
              const w = 260 - t * 170;
              return (
                <g key={i}>
                  <rect x={960 - w / 2} y={120 + t * 130} width={w} height={14} rx={7} fill={world.warm.sun} opacity={0.85} />
                  <Glow x={960} y={130 + t * 130} r={200 - t * 110} color={world.warm.sun} opacity={0.26} id={`hl-${i}`} />
                </g>
              );
            })}
          </Plate>
        }
        foregroundLayer={
          <Plate>
            <rect x={-120} y={-60} width={200} height={1220} fill="#07080D" />
            <rect x={1840} y={-60} width={220} height={1220} fill="#07080D" />
          </Plate>
        }
      >
        {children}
      </EnvironmentStage>
    );
  }

  /* ---------------- classroom ---------------- */
  return (
    <EnvironmentStage
      timeOfDay={timeOfDay}
      atmosphere={atmosphere}
      cameraMove={cameraMove}
      focusX={focusX}
      backgroundLayer={
        <Plate>
          <rect x={-100} y={-100} width={2120} height={1080} fill={lighting.wall} />
          <rect x={-100} y={930} width={2120} height={22} fill={lighting.floor} />

          {/* akıllı tahta */}
          <rect x={200} y={180} width={720} height={420} rx={10} fill="#102A22" />
          <rect x={216} y={196} width={688} height={388} rx={6} fill="#14362B" />
          {new Array(5).fill(0).map((_, i) => (
            <rect
              key={i}
              x={262}
              y={246 + i * 64}
              width={180 + noise(i * 4.2 + Math.floor(frame / 40)) * 420}
              height={9}
              rx={4}
              fill="#DDE6E0"
              opacity={0.5}
            />
          ))}
          <rect x={200} y={600} width={720} height={16} fill="#2B313E" />

          <WallClock x={1070} y={250} r={64} frame={frame} />

          {/* büyük pencereler, sağ duvar */}
          <Window x={1240} y={150} w={300} h={470} lighting={lighting} id="sch1" frame={frame} cityOutside={false} />
          <Window x={1590} y={150} w={300} h={470} lighting={lighting} id="sch2" frame={frame} cityOutside={false} />
        </Plate>
      }
      midgroundLayer={
        <Plate>
          {/* çapraz gün ışığı huzmeleri */}
          <SunShaft x={1390} y={620} width={300} length={760} angle={22} color={lighting.keyLight} opacity={lighting.keyStrength * 0.3} id="sh1" />
          <SunShaft x={1740} y={620} width={300} length={760} angle={22} color={lighting.keyLight} opacity={lighting.keyStrength * 0.24} id="sh2" />

          <rect x={-100} y={952} width={2120} height={240} fill={lighting.floor} />

          {/* öğrenci sıraları, perspektifli üç sıra */}
          {[0, 1, 2].map((row) => {
            const t = row / 2;
            const y = 700 + t * 170;
            const scale = 0.72 + t * 0.4;
            return new Array(4).fill(0).map((_, col) => {
              const x = 230 + col * 430 * scale + t * 40;
              const w = 250 * scale;
              const h = 14 * scale;
              return (
                <g key={`${row}-${col}`} opacity={row === 2 ? 1 : 0.95}>
                  <rect x={x} y={y} width={w} height={h} rx={4} fill="#4A3B2A" />
                  <rect x={x + 14} y={y + h} width={10 * scale} height={110 * scale} fill="#2B313E" />
                  <rect x={x + w - 24} y={y + h} width={10 * scale} height={110 * scale} fill="#2B313E" />
                  {/* sandalye */}
                  <rect x={x + 40} y={y + 78 * scale} width={120 * scale} height={10 * scale} rx={4} fill="#3A4152" />
                </g>
              );
            });
          })}
        </Plate>
      }
      foregroundLayer={
        <Plate>
          <rect x={-120} y={-60} width={160} height={1220} fill="#07080D" />
          <rect x={1880} y={-60} width={180} height={1220} fill="#07080D" />
          {/* en öndeki sıranın bulanık kenarı */}
          <g style={{ filter: "blur(8px)" }} opacity={0.92}>
            <rect x={-100} y={990} width={2120} height={120} rx={10} fill="#0A0C11" />
          </g>
        </Plate>
      }
    >
      {children}
    </EnvironmentStage>
  );
};

export const schoolAnchor = (pose?: string, variant?: string): CharacterAnchor => {
  if (variant === "hallway") return { x: 700, y: 980, scale: 0.92 };
  if (pose === "sitting_desk") return { x: 1180, y: 940, scale: 0.86 };
  return { x: 1060, y: 960, scale: 0.88 };
};

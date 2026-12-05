import React from "react";
import { useCurrentFrame } from "remotion";
import { EnvironmentStage } from "../components/EnvironmentStage";
import { getLighting, type CharacterAnchor } from "./lighting";
import type { EnvironmentProps } from "./types";
import { BuildingRow, Glow, LightCone, Plate, Sky } from "./parts";
import { noise } from "../components/timeline";
import { hexAlpha, world } from "../theme";

const StreetLamp: React.FC<{
  x: number;
  baseY: number;
  height: number;
  on: boolean;
  id: string;
  frame: number;
}> = ({ x, baseY, height, on, id, frame }) => {
  const flicker = on ? 0.9 + 0.1 * Math.sin(frame / 5 + x) : 0;
  return (
    <g>
      <rect x={x - 5} y={baseY - height} width={10} height={height} fill={world.shadow.deep} />
      <path
        d={`M${x} ${baseY - height} q0 -34 42 -34`}
        fill="none"
        stroke={world.shadow.deep}
        strokeWidth={10}
      />
      <ellipse cx={x + 44} cy={baseY - height - 28} rx={20} ry={9} fill={on ? world.warm.bulb : "#2A2F3C"} />
      {on ? (
        <>
          <LightCone
            x={x + 44}
            y={baseY - height - 22}
            topWidth={46}
            bottomWidth={330}
            height={height + 30}
            color={world.warm.bulb}
            opacity={0.3 * flicker}
            id={id}
          />
          <Glow x={x + 44} y={baseY - height - 26} r={130} color={world.warm.bulb} opacity={0.42 * flicker} id={`sl-${id}`} />
          {/* kaldırıma düşen ışık havuzu */}
          <ellipse cx={x + 44} cy={baseY + 6} rx={150} ry={26} fill={hexAlpha(world.warm.bulb, 0.14 * flicker)} />
        </>
      ) : null}
    </g>
  );
};

/** Ön planda hızla geçen, bulanık araba farları. */
const PassingCar: React.FC<{ frame: number }> = ({ frame }) => {
  const cycle = 150;
  const phase = Math.floor(frame / cycle);
  const t = (frame % cycle) / cycle;
  const seed = noise(phase * 3.3);
  if (seed > 0.62) return null; // her tur araba geçmez
  const dir = seed > 0.31 ? 1 : -1;
  const x = dir > 0 ? t * 2600 - 400 : 2200 - t * 2600;
  const warm = dir > 0;
  return (
    <g opacity={0.8} style={{ filter: "blur(10px)" }}>
      <rect
        x={x}
        y={968}
        width={360}
        height={54}
        rx={27}
        fill={warm ? world.warm.lamp : world.drama}
        opacity={0.5}
      />
      <ellipse cx={x + (warm ? 340 : 20)} cy={994} rx={70} ry={30} fill={warm ? world.warm.sun : "#FFD9DA"} opacity={0.75} />
    </g>
  );
};

/**
 * Perspektifli sokak: kaldırım ve asfalt, ışık konisi yayan lambalar,
 * vitrinli dükkânlar, apartman girişi ve ön planda geçen araba farları.
 */
export const StreetEnv: React.FC<EnvironmentProps> = ({
  timeOfDay = "night",
  atmosphere = "rain",
  cameraMove = "slow_zoom_in",
  children,
  focusX,
}) => {
  const frame = useCurrentFrame();
  const lighting = getLighting(timeOfDay);
  const lampsOn = lighting.lampsOn;

  return (
    <EnvironmentStage
      timeOfDay={timeOfDay}
      atmosphere={atmosphere}
      cameraMove={cameraMove}
      focusX={focusX}
      backgroundLayer={
        <Plate>
          <Sky lighting={lighting} id="street" />
          <BuildingRow lighting={lighting} frame={frame} depth={0.25} baseY={330} seed={7} count={12} />
          <Glow x={960} y={620} r={700} color={lighting.keyLight} opacity={lighting.stars ? 0.12 : 0.34} id="streethz" />
        </Plate>
      }
      midgroundLayer={
        <Plate>
          {/* karşı kaldırımdaki yapı bloğu */}
          <rect x={-100} y={300} width={2120} height={400} fill="#141821" />

          {/* vitrinler */}
          {[120, 560, 1020, 1480].map((x, i) => (
            <g key={x}>
              <rect x={x} y={430} width={320} height={270} fill={world.shadow.mid} />
              <rect
                x={x + 22}
                y={470}
                width={276}
                height={170}
                fill={
                  lampsOn
                    ? i % 2 === 0
                      ? hexAlpha(world.warm.bulb, 0.5)
                      : hexAlpha(world.cool.screen, 0.42)
                    : hexAlpha("#9CC3E0", 0.18)
                }
              />
              {lampsOn ? (
                <ellipse
                  cx={x + 160}
                  cy={720}
                  rx={190}
                  ry={34}
                  fill={hexAlpha(i % 2 === 0 ? world.warm.bulb : world.cool.screen, 0.12)}
                />
              ) : null}
              {/* tente */}
              <path
                d={`M${x + 6} 430 L${x + 314} 430 L${x + 286} 392 L${x + 34} 392 Z`}
                fill={i % 2 === 0 ? world.drama : world.cool.neon}
                opacity={0.78}
              />
            </g>
          ))}

          {/* apartman girişi */}
          <g>
            <rect x={1480} y={330} width={340} height={370} fill="#1A1F2C" />
            <rect x={1596} y={470} width={118} height={230} rx={6} fill={world.shadow.deep} />
            <circle cx={1700} cy={592} r={6} fill={world.warm.bulb} />
            <rect x={1584} y={436} width={142} height={16} rx={8} fill={world.shadow.soft} />
            {lampsOn ? (
              <Glow x={1655} y={452} r={120} color={world.warm.bulb} opacity={0.4} id="doorglow" />
            ) : null}
          </g>

          {/* kaldırım */}
          <path d="M-100 700 L2020 700 L2020 790 L-100 790 Z" fill="#20242F" />
          <path d="M-100 786 L2020 786 L2020 800 L-100 800 Z" fill="#2B303D" />

          {/* asfalt, perspektifli */}
          <path d="M-200 800 L2120 800 L2320 1180 L-400 1180 Z" fill="#101319" />
          {/* yol çizgileri */}
          {new Array(9).fill(0).map((_, i) => {
            const t = i / 9;
            const y = 840 + t * 300;
            const w = 70 + t * 150;
            return (
              <rect
                key={i}
                x={200 + t * 180 + i * 190}
                y={y}
                width={w}
                height={7 + t * 8}
                fill="#3A4152"
                opacity={0.6}
              />
            );
          })}
          {/* ıslak asfalt yansıması */}
          {lampsOn ? (
            <>
              <rect x={300} y={800} width={120} height={330} fill={hexAlpha(world.warm.bulb, 0.07)} />
              <rect x={1180} y={800} width={150} height={330} fill={hexAlpha(world.cool.neon, 0.07)} />
            </>
          ) : null}

          <StreetLamp x={300} baseY={790} height={430} on={lampsOn} id="l1" frame={frame} />
          <StreetLamp x={1180} baseY={790} height={400} on={lampsOn} id="l2" frame={frame} />
        </Plate>
      }
      foregroundLayer={
        <Plate>
          <PassingCar frame={frame} />
          {/* en öndeki lamba direği — çerçeveyi keser */}
          <rect x={1770} y={120} width={22} height={1000} fill="#07080D" />
          <path d="M1781 160 q0 -56 -70 -56" fill="none" stroke="#07080D" strokeWidth={20} />
          <ellipse cx={1706} cy={112} rx={30} ry={13} fill={lampsOn ? world.warm.bulb : "#22272F"} />
          {lampsOn ? (
            <Glow x={1706} y={112} r={200} color={world.warm.bulb} opacity={0.4} id="fglamp" />
          ) : null}
        </Plate>
      }
    >
      {children}
    </EnvironmentStage>
  );
};

export const streetAnchor = (): CharacterAnchor => ({
  x: 800,
  y: 806,
  scale: 0.9,
});

import React from "react";
import { useCurrentFrame } from "remotion";
import { EnvironmentStage } from "../components/EnvironmentStage";
import { getLighting, type CharacterAnchor } from "./lighting";
import type { EnvironmentProps } from "./types";
import { CoffeeCup, DeskLamp, Glow, Plant, Plate, Window } from "./parts";
import { noise } from "../components/timeline";
import { hexAlpha, world } from "../theme";

/** Ekranda akan kod satırları ve küçük bir grafik. */
const Monitor: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
  frame: number;
  chart?: boolean;
  id: string;
}> = ({ x, y, w, h, frame, chart = false, id }) => {
  const flicker = 0.9 + 0.1 * Math.sin(frame / 6 + x);
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={10} fill="#0B0D12" />
      <rect
        x={x + 10}
        y={y + 10}
        width={w - 20}
        height={h - 20}
        rx={5}
        fill={hexAlpha(world.cool.screen, 0.13 * flicker)}
      />
      {chart ? (
        <g>
          {new Array(9).fill(0).map((_, i) => {
            const bh = 20 + noise(i * 3.1 + Math.floor(frame / 24)) * (h - 90);
            return (
              <rect
                key={i}
                x={x + 30 + i * ((w - 70) / 9)}
                y={y + h - 34 - bh}
                width={(w - 70) / 9 - 10}
                height={bh}
                rx={3}
                fill={i % 3 === 0 ? world.drama : world.cool.screen}
                opacity={0.8}
              />
            );
          })}
          <rect x={x + 24} y={y + h - 32} width={w - 48} height={3} fill={hexAlpha("#FFFFFF", 0.25)} />
        </g>
      ) : (
        <g>
          {new Array(9).fill(0).map((_, i) => {
            // satırlar yukarı kayar: derleme logu gibi
            const scroll = Math.floor(frame / 9);
            const seed = noise((i + scroll) * 2.7);
            return (
              <rect
                key={i}
                x={x + 26 + (seed > 0.7 ? 28 : 0)}
                y={y + 28 + i * ((h - 56) / 9)}
                width={(w - 70) * (0.25 + seed * 0.6)}
                height={8}
                rx={4}
                fill={seed > 0.86 ? world.drama : seed > 0.6 ? world.warm.bulb : world.cool.screen}
                opacity={0.55 + seed * 0.3}
              />
            );
          })}
        </g>
      )}
      <Glow x={x + w / 2} y={y + h / 2} r={w * 0.9} color={world.cool.screen} opacity={0.2 * flicker} id={id} />
      <rect x={x + w / 2 - 34} y={y + h} width={68} height={16} fill="#232936" />
      <rect x={x + w / 2 - 70} y={y + h + 16} width={140} height={10} rx={5} fill="#232936" />
    </g>
  );
};

/**
 * Modern ofis: cam bölme, çift monitörlü çalışma masası, buharı tüten kahve,
 * masa lambası ve arkada şehir manzaralı pencere.
 */
export const OfficeEnv: React.FC<EnvironmentProps> = ({
  timeOfDay = "sunset",
  atmosphere = "screen_glow",
  cameraMove = "slow_zoom_in",
  children,
  focusX,
}) => {
  const frame = useCurrentFrame();
  const lighting = getLighting(timeOfDay);

  return (
    <EnvironmentStage
      timeOfDay={timeOfDay}
      atmosphere={atmosphere}
      cameraMove={cameraMove}
      focusX={focusX}
      backgroundLayer={
        <Plate>
          <rect x={-100} y={-100} width={2120} height={1070} fill={lighting.wall} />
          {/* şehir manzaralı bant pencere */}
          <Window x={120} y={120} w={1680} h={470} lighting={lighting} id="office" frame={frame} panes={5} />
          <rect x={-100} y={930} width={2120} height={24} fill={lighting.floor} />
          <Glow x={960} y={360} r={820} color={lighting.keyLight} opacity={lighting.keyStrength * 0.18} id="officehz" />
        </Plate>
      }
      midgroundLayer={
        <Plate>
          {/* cam bölme */}
          <rect x={1480} y={160} width={16} height={790} fill={hexAlpha("#FFFFFF", 0.1)} />
          <rect x={1496} y={160} width={430} height={790} fill={hexAlpha(world.cool.screen, 0.05)} />
          <rect x={1680} y={160} width={10} height={790} fill={hexAlpha("#FFFFFF", 0.07)} />

          <rect x={-100} y={950} width={2120} height={240} fill={lighting.floor} />

          <ellipse cx={740} cy={966} rx={560} ry={24} fill={hexAlpha("#000000", lighting.shadowStrength * 0.42)} />

          <Monitor x={250} y={498} w={320} h={226} frame={frame} id="m1" />
          <Monitor x={610} y={486} w={350} h={238} frame={frame} chart id="m2" />

          <DeskLamp x={186} baseY={742} height={180} on={lighting.lampsOn} id="desklamp" frame={frame} />
          <Plant x={1820} baseY={950} scale={1.05} />
        </Plate>
      }
      midgroundFrontLayer={
        <Plate>
          {/* masa tablası karakterin kucağını örter — böylece masaya oturmuş olur */}
          <rect x={120} y={742} width={1320} height={24} rx={6} fill="#3A4357" />
          <rect x={120} y={766} width={1320} height={58} fill="#2A313F" />
          <rect x={160} y={824} width={20} height={140} fill="#252B37" />
          <rect x={1384} y={824} width={20} height={140} fill="#252B37" />
          <rect x={470} y={752} width={280} height={14} rx={6} fill="#2B313E" />
          <ellipse cx={810} cy={758} rx={22} ry={13} fill="#2B313E" />
          <CoffeeCup x={1010} baseY={742} frame={frame} scale={0.95} />
        </Plate>
      }
      foregroundLayer={
        <Plate>
          <rect x={-120} y={-60} width={150} height={1200} fill="#07080D" />
          <rect x={1900} y={-60} width={160} height={1200} fill="#07080D" />
          {/* ön planda bulanık bir sandalye sırtlığı */}
          <g style={{ filter: "blur(7px)" }} opacity={0.9}>
            <rect x={60} y={790} width={300} height={420} rx={40} fill="#0A0C11" />
          </g>
        </Plate>
      }
    >
      {children}
    </EnvironmentStage>
  );
};

export const officeAnchor = (pose?: string): CharacterAnchor => {
  // masanın sağ ucunda oturur; monitörleri kapatmaz, kucağını masa örter
  if (pose === "sitting_desk") return { x: 1240, y: 920, scale: 0.95 };
  return { x: 1640, y: 952, scale: 0.86 };
};

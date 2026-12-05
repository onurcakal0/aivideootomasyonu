import React from "react";
import { useCurrentFrame } from "remotion";
import { EnvironmentStage } from "../components/EnvironmentStage";
import { getLighting, type CharacterAnchor } from "./lighting";
import type { EnvironmentProps } from "./types";
import { DeskLamp, Glow, Plant, Plate, SunShaft, Window } from "./parts";
import { noise } from "../components/timeline";
import { hexAlpha, world } from "../theme";

/**
 * Oturma odası: koltuk, sehpa, duvara yansıyan TV ışığı, ayaklı lamba,
 * perdeli pencere ve ev bitkisi. Günlük sahneler ve telefon konuşmaları için.
 */
export const LivingRoomEnv: React.FC<EnvironmentProps> = ({
  timeOfDay = "sunset",
  atmosphere = "none",
  cameraMove = "slow_zoom_in",
  children,
  focusX,
}) => {
  const frame = useCurrentFrame();
  const lighting = getLighting(timeOfDay);
  const lampsOn = lighting.lampsOn;

  // TV: sahne değiştikçe renk ve parlaklık oynar
  const tvPhase = Math.floor(frame / 42);
  const tvHue = [world.cool.screen, world.cool.neon, world.warm.lamp][tvPhase % 3] as string;
  const tvPulse = 0.6 + 0.4 * noise(Math.floor(frame / 4));

  return (
    <EnvironmentStage
      timeOfDay={timeOfDay}
      atmosphere={atmosphere}
      cameraMove={cameraMove}
      focusX={focusX}
      backgroundLayer={
        <Plate>
          <rect x={-100} y={-100} width={2120} height={1070} fill={lighting.wall} />
          <rect x={-100} y={-100} width={2120} height={1070} fill={hexAlpha(lighting.keyLight, 0.05)} />
          <rect x={-100} y={938} width={2120} height={24} fill={lighting.floor} />

          <Window x={240} y={170} w={470} h={450} lighting={lighting} id="living" frame={frame} />
          {/* perde */}
          <path d="M196 150 L300 150 L286 660 L196 660 Z" fill="#3A4152" opacity={0.95} />
          <path d="M650 150 L754 150 L754 660 L664 660 Z" fill="#3A4152" opacity={0.95} />
          <rect x={186} y={140} width={578} height={14} rx={7} fill="#2B313E" />

          <SunShaft
            x={470}
            y={620}
            width={380}
            length={660}
            angle={-14}
            color={lighting.keyLight}
            opacity={lighting.keyStrength * 0.26}
            id="livshaft"
          />

          {/* duvar rafı ve çerçeveler */}
          <rect x={1080} y={250} width={420} height={12} rx={6} fill="#2B313E" />
          <rect x={1120} y={190} width={78} height={60} rx={4} fill="#2B313E" />
          <rect x={1230} y={176} width={60} height={74} rx={4} fill="#2B313E" />
        </Plate>
      }
      midgroundLayer={
        <Plate>
          <rect x={-100} y={958} width={2120} height={240} fill={lighting.floor} />

          {/* TV, izleyiciye sırtı dönük: ışığı odaya vuruyor */}
          <g>
            <rect x={1420} y={330} width={380} height={236} rx={10} fill="#0B0D12" />
            <rect
              x={1434}
              y={344}
              width={352}
              height={208}
              rx={6}
              fill={hexAlpha(tvHue, 0.5 * tvPulse)}
            />
            {new Array(5).fill(0).map((_, i) => (
              <rect
                key={i}
                x={1450}
                y={364 + i * 38}
                width={120 + noise(i + tvPhase) * 200}
                height={18}
                rx={9}
                fill={hexAlpha("#FFFFFF", 0.14)}
              />
            ))}
            <rect x={1570} y={566} width={80} height={14} fill="#232936" />
            <Glow x={1610} y={450} r={620} color={tvHue} opacity={0.26 * tvPulse} id="tvglow" />
          </g>

          {/* koltuk */}
          <g>
            <rect x={620} y={680} width={620} height={190} rx={34} fill="#3C4458" />
            <rect x={596} y={636} width={74} height={236} rx={30} fill="#49526A" />
            <rect x={1190} y={636} width={74} height={236} rx={30} fill="#49526A" />
            <rect x={660} y={648} width={250} height={66} rx={22} fill="#49526A" />
            <rect x={940} y={648} width={250} height={66} rx={22} fill="#49526A" />
            <rect x={676} y={866} width={26} height={86} fill="#232936" />
            <rect x={1158} y={866} width={26} height={86} fill="#232936" />
            <ellipse cx={930} cy={956} rx={360} ry={22} fill={hexAlpha("#000000", lighting.shadowStrength * 0.45)} />
          </g>

          {/* sehpa */}
          <rect x={790} y={904} width={300} height={16} rx={8} fill="#2B313E" />
          <rect x={812} y={920} width={14} height={48} fill="#232936" />
          <rect x={1054} y={920} width={14} height={48} fill="#232936" />
          <rect x={860} y={880} width={64} height={24} rx={4} fill="#49526A" />

          {/* ayaklı lamba */}
          <DeskLamp x={1336} baseY={956} height={360} on={lampsOn} id="floorlamp" frame={frame} />

          <Plant x={300} baseY={956} scale={0.95} />
        </Plate>
      }
      foregroundLayer={
        <Plate>
          <rect x={-120} y={-60} width={170} height={1200} fill="#07080D" />
          <rect x={1870} y={-60} width={190} height={1200} fill="#07080D" />
          {/* halı */}
          <path d="M420 1080 L1560 1080 L1380 968 L600 968 Z" fill="#191D26" opacity={0.9} />
        </Plate>
      }
    >
      {children}
    </EnvironmentStage>
  );
};

export const livingRoomAnchor = (pose?: string): CharacterAnchor => {
  if (pose === "sitting_bed" || pose === "sitting_desk") {
    return { x: 930, y: 900, scale: 0.92 };
  }
  return { x: 500, y: 960, scale: 0.95 };
};

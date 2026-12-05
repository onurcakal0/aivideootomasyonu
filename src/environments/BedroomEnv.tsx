import React from "react";
import { useCurrentFrame } from "remotion";
import { EnvironmentStage } from "../components/EnvironmentStage";
import { getLighting, type CharacterAnchor } from "./lighting";
import type { EnvironmentProps } from "./types";
import { DeskLamp, Glow, Plate, SunShaft, Window } from "./parts";
import { hexAlpha, world } from "../theme";

/**
 * Yatak odası: yatak ve yorgan, başucu komodini ve lambası, çalışma masası,
 * duvarda minimal poster ve dışarıdaki saati gösteren büyük pencere.
 * Karakter yatakta uzanabilir (`sleeping`) veya yatağın kenarına oturabilir.
 */
export const BedroomEnv: React.FC<EnvironmentProps> = ({
  timeOfDay = "night",
  atmosphere = "none",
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
          {/* arka duvar */}
          <rect x={-100} y={-100} width={2120} height={1060} fill={lighting.wall} />
          <rect x={-100} y={-100} width={2120} height={1060} fill={hexAlpha(lighting.keyLight, 0.05)} />
          {/* süpürgelik */}
          <rect x={-100} y={928} width={2120} height={26} fill={lighting.floor} />

          <Window
            x={1180}
            y={150}
            w={520}
            h={430}
            lighting={lighting}
            id="bed"
            frame={frame}
          />

          {/* pencereden içeri düşen huzme */}
          <SunShaft
            x={1440}
            y={580}
            width={430}
            length={700}
            angle={16}
            color={lighting.keyLight}
            opacity={lighting.keyStrength * 0.3}
            id="bedshaft"
          />

          {/* poster + raf */}
          <rect x={300} y={200} width={220} height={290} rx={6} fill="#222838" />
          <circle cx={410} cy={320} r={62} fill={hexAlpha(world.drama, 0.5)} />
          <rect x={340} y={416} width={140} height={10} rx={5} fill={hexAlpha(world.cool.neon, 0.6)} />
          <rect x={620} y={300} width={300} height={12} rx={6} fill="#2B313E" />
          {[640, 700, 760].map((bx, i) => (
            <rect key={bx} x={bx} y={246} width={22} height={54} rx={3} fill={[world.drama, world.cool.neon, world.warm.lamp][i]} opacity={0.75} />
          ))}
        </Plate>
      }
      midgroundLayer={
        <Plate>
          {/* zemin */}
          <rect x={-100} y={948} width={2120} height={240} fill={lighting.floor} />
          <rect x={-100} y={948} width={2120} height={8} fill="#232936" />

          {/* çalışma masası (solda) */}
          <rect x={180} y={660} width={430} height={18} rx={4} fill="#2B313E" />
          <rect x={200} y={678} width={16} height={272} fill="#232936" />
          <rect x={574} y={678} width={16} height={272} fill="#232936" />
          <rect x={300} y={548} width={200} height={118} rx={8} fill="#0E1015" />
          <rect
            x={310}
            y={558}
            width={180}
            height={98}
            rx={4}
            fill={hexAlpha(world.cool.screen, 0.26 + 0.1 * Math.sin(frame / 9))}
          />
          <rect x={378} y={666} width={44} height={14} fill="#232936" />

          {/* yatak */}
          <g>
            {/* başlık */}
            <rect x={690} y={520} width={40} height={300} rx={10} fill="#2B313E" />
            {/* karyola */}
            <rect x={690} y={760} width={720} height={60} rx={14} fill="#2B313E" />
            <rect x={700} y={690} width={700} height={78} rx={18} fill="#333B4D" />
            {/* yastık */}
            <rect x={726} y={648} width={190} height={66} rx={28} fill="#49536B" />
            {/* yatak ayakları */}
            <rect x={716} y={818} width={22} height={126} fill="#232936" />
            <rect x={1364} y={818} width={22} height={126} fill="#232936" />
            {/* yere düşen gölge */}
            <ellipse cx={1050} cy={950} rx={420} ry={26} fill={hexAlpha("#000000", lighting.shadowStrength * 0.5)} />
          </g>

          {/* komodin + başucu lambası */}
          <rect x={1452} y={742} width={160} height={206} rx={8} fill="#2B313E" />
          <rect x={1468} y={790} width={128} height={12} rx={6} fill="#1A1F2A" />
          <DeskLamp x={1532} baseY={742} height={112} on={lampsOn} id="bedside" frame={frame} />

          {lampsOn ? (
            <Glow x={1532} y={660} r={420} color={world.warm.bulb} opacity={0.18} id="bedroomamb" />
          ) : null}
        </Plate>
      }
      foregroundLayer={
        <Plate>
          {/* kapı çerçevesi, solda — izleyici odaya bakıyormuş hissi */}
          <rect x={-120} y={-60} width={180} height={1200} fill="#07080D" />
          <rect x={1860} y={-60} width={200} height={1200} fill="#07080D" />
          {/* yere serili halı kenarı */}
          <path d="M-100 1080 L2020 1080 L1800 1010 L120 1010 Z" fill="#0C1016" opacity={0.85} />
        </Plate>
      }
    >
      {children}
    </EnvironmentStage>
  );
};

export const bedroomAnchor = (pose?: string): CharacterAnchor => {
  if (pose === "sleeping") {
    // yatak yüzeyinin üstünde: yastık başlığa yakın, yorgan ayak ucuna doğru
    return { x: 1000, y: 890, scale: 1.26 };
  }
  if (pose === "sitting_bed") {
    // yatağın kenarında oturuyor
    return { x: 1010, y: 950, scale: 0.95 };
  }
  // ayakta duran pozlar yatağın üstüne basmasın: odanın boş zemini solda
  return { x: 560, y: 1010, scale: 0.95 };
};

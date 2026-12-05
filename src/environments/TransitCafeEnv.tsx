import React from "react";
import { useCurrentFrame } from "remotion";
import { EnvironmentStage } from "../components/EnvironmentStage";
import { getLighting, type CharacterAnchor } from "./lighting";
import type { EnvironmentProps } from "./types";
import { CoffeeCup, Glow, Plant, Plate, Window } from "./parts";
import { noise } from "../components/timeline";
import { hexAlpha, world } from "../theme";

/** Metro penceresinden hızla kayan şehir ışıkları. */
const RushingLights: React.FC<{
  frame: number;
  x: number;
  y: number;
  w: number;
  h: number;
  lit: boolean;
}> = ({ frame, x, y, w, h, lit }) => (
  <g>
    {new Array(30).fill(0).map((_, i) => {
      const seed = noise(i * 3.9);
      const speed = 900 + seed * 1500;
      const span = w + 500;
      const lx = x + ((((frame / 30) * -speed + seed * span) % span) + span) % span - 150;
      const lh = 20 + seed * (h * 0.6);
      const color = seed > 0.72 ? world.warm.bulb : seed > 0.4 ? world.cool.screen : world.cool.neon;
      return (
        <rect
          key={i}
          x={lx}
          y={y + seed * (h - lh)}
          width={10 + seed * 46}
          height={lh}
          rx={5}
          fill={color}
          opacity={lit ? 0.3 + seed * 0.4 : 0.14 + seed * 0.2}
          style={{ filter: "blur(3px)" }}
        />
      );
    })}
  </g>
);

/**
 * Hikâye içi geçiş mekânı.
 * `variant="cafe"`: pencere kenarı masa, kahve, dışarıdan geçen sokak.
 * `variant="commute"`: metro/otobüs penceresi, hızla kayan şehir ışıkları ve
 * hafif araç sarsıntısı.
 */
export const TransitCafeEnv: React.FC<EnvironmentProps> = ({
  timeOfDay = "night",
  atmosphere = "none",
  cameraMove = "slow_zoom_in",
  variant = "cafe",
  children,
  focusX,
}) => {
  const frame = useCurrentFrame();
  const lighting = getLighting(timeOfDay);
  const commute = variant === "commute";

  // araç sarsıntısı — iki frekansın toplamı, deterministik
  const shakeY = commute ? Math.sin(frame / 2.1) * 2.4 + Math.sin(frame / 5.7) * 1.6 : 0;
  const shakeX = commute ? Math.sin(frame / 3.4) * 1.6 : 0;

  if (commute) {
    return (
      <EnvironmentStage
        timeOfDay={timeOfDay}
        atmosphere={atmosphere}
        cameraMove={cameraMove}
        focusX={focusX}
        backgroundLayer={
          <Plate>
            <rect x={-100} y={-100} width={2120} height={1280} fill="#0E1015" />
            {/* pencere boşluğu */}
            <rect x={300} y={240} width={1320} height={430} rx={18} fill={lighting.skyTop} />
            <RushingLights frame={frame} x={300} y={250} w={1320} h={410} lit={lighting.lampsOn} />
            <Glow x={960} y={450} r={700} color={world.cool.neon} opacity={0.18} id="metroglow" />
          </Plate>
        }
        midgroundLayer={
          <Plate style={{ transform: `translate(${shakeX}px, ${shakeY}px)` }}>
            {/* vagon gövdesi */}
            <rect x={-100} y={-100} width={2120} height={360} fill="#1A1F29" />
            <rect x={-100} y={660} width={2120} height={520} fill="#1A1F29" />
            <rect x={-100} y={660} width={2120} height={14} fill="#2B313E" />
            {/* pencere çerçevesi */}
            <rect x={300} y={240} width={1320} height={430} rx={18} fill="none" stroke="#2B313E" strokeWidth={20} />
            <rect x={952} y={240} width={16} height={430} fill="#2B313E" />

            {/* tavan tutamakları, sarsıntıyla sallanır */}
            {[520, 760, 1160, 1400].map((hx, i) => {
              const swing = Math.sin(frame / 11 + i) * 5;
              return (
                <g key={hx} transform={`rotate(${swing} ${hx} 0)`}>
                  <rect x={hx - 3} y={0} width={6} height={150} fill="#3A4152" />
                  <circle cx={hx} cy={166} r={20} fill="none" stroke="#3A4152" strokeWidth={8} />
                </g>
              );
            })}

            {/* koltuk sırası */}
            <rect x={120} y={700} width={1680} height={120} rx={16} fill="#2C3A52" />
            <rect x={120} y={700} width={1680} height={26} rx={13} fill="#39496620" />
            {new Array(7).fill(0).map((_, i) => (
              <rect key={i} x={160 + i * 236} y={700} width={6} height={120} fill="#223047" />
            ))}
            <rect x={-100} y={940} width={2120} height={200} fill="#141821" />

            {/* bilgi şeridi */}
            <rect x={620} y={120} width={680} height={56} rx={8} fill="#0B0D12" />
            <rect
              x={636}
              y={134}
              width={320 + noise(Math.floor(frame / 20)) * 300}
              height={28}
              rx={6}
              fill={hexAlpha(world.drama, 0.75)}
            />
          </Plate>
        }
        foregroundLayer={
          <Plate>
            <rect x={-120} y={-60} width={180} height={1220} fill="#07080D" />
            <rect x={1860} y={-60} width={200} height={1220} fill="#07080D" />
            {/* ön planda bulanık bir direk */}
            <rect x={1660} y={120} width={26} height={900} rx={13} fill="#0A0C11" style={{ filter: "blur(4px)" }} />
          </Plate>
        }
      >
        {children}
      </EnvironmentStage>
    );
  }

  /* ---------------- cafe ---------------- */
  return (
    <EnvironmentStage
      timeOfDay={timeOfDay}
      atmosphere={atmosphere}
      cameraMove={cameraMove}
      focusX={focusX}
      backgroundLayer={
        <Plate>
          <rect x={-100} y={-100} width={2120} height={1080} fill="#2A211C" />
          <rect x={-100} y={920} width={2120} height={24} fill="#15110F" />
          <Window x={820} y={130} w={980} h={520} lighting={lighting} id="cafe" frame={frame} panes={3} />
          {/* dışarıda geçen silüetler */}
          {[0, 1].map((i) => {
            const t = ((frame / 30) * (70 + i * 40) + i * 900) % 1600;
            return (
              <rect
                key={i}
                x={820 + t - 200}
                y={430}
                width={52}
                height={190}
                rx={22}
                fill="#0B0D12"
                opacity={0.55}
              />
            );
          })}
          {/* menü tahtası */}
          <rect x={120} y={190} width={520} height={330} rx={8} fill="#171310" />
          {new Array(6).fill(0).map((_, i) => (
            <rect key={i} x={166} y={240 + i * 44} width={160 + noise(i * 2.3) * 250} height={8} rx={4} fill="#C9B79A" opacity={0.45} />
          ))}
          <Glow x={1300} y={380} r={620} color={lighting.keyLight} opacity={lighting.keyStrength * 0.3} id="cafehz" />
        </Plate>
      }
      midgroundLayer={
        <Plate>
          <rect x={-100} y={944} width={2120} height={240} fill="#18120F" />

          {/* sarkıt lambalar */}
          {[420, 700, 1460].map((lx, i) => (
            <g key={lx}>
              <rect x={lx - 3} y={0} width={6} height={210} fill="#2B2420" />
              <path d={`M${lx - 54} 280 L${lx + 54} 280 L${lx + 30} 210 L${lx - 30} 210 Z`} fill={world.warm.lamp} />
              <Glow x={lx} y={292} r={230} color={world.warm.bulb} opacity={0.34} id={`cafelamp-${i}`} />
            </g>
          ))}

          {/* pencere kenarı masa */}
          <rect x={940} y={740} width={620} height={20} rx={8} fill="#5A4030" />
          <rect x={1230} y={760} width={20} height={200} fill="#3A2A20" />
          <ellipse cx={1240} cy={962} rx={230} ry={20} fill={hexAlpha("#000000", lighting.shadowStrength * 0.4)} />
          <CoffeeCup x={1080} baseY={740} frame={frame} scale={1} />
          <rect x={1330} y={714} width={170} height={26} rx={6} fill="#2B313E" />

          {/* arka masa ve sandalyeler */}
          <rect x={220} y={700} width={360} height={16} rx={8} fill="#5A4030" />
          <rect x={390} y={716} width={16} height={150} fill="#3A2A20" />
          <rect x={160} y={660} width={60} height={210} rx={12} fill="#3A2A20" />

          {/* tezgâh */}
          <rect x={-100} y={660} width={240} height={300} fill="#2A1F18" />
          <Plant x={720} baseY={952} scale={0.8} />
        </Plate>
      }
      foregroundLayer={
        <Plate>
          <rect x={-120} y={-60} width={150} height={1220} fill="#07080D" />
          <rect x={1890} y={-60} width={170} height={1220} fill="#07080D" />
          <g style={{ filter: "blur(9px)" }} opacity={0.9}>
            <rect x={1540} y={720} width={300} height={420} rx={40} fill="#0A0C11" />
          </g>
        </Plate>
      }
    >
      {children}
    </EnvironmentStage>
  );
};

export const transitCafeAnchor = (
  pose?: string,
  variant?: string,
): CharacterAnchor => {
  if (variant === "commute") {
    // koltuk yüzeyi y=700; oturan figürün kalçası oraya gelsin diye çapa aşağıda
    if (pose === "sitting_bed" || pose === "sitting_desk") {
      return { x: 660, y: 846, scale: 0.9 };
    }
    return { x: 660, y: 952, scale: 0.88 };
  }
  if (pose === "sitting_desk" || pose === "sitting_bed") {
    return { x: 1430, y: 930, scale: 0.88 };
  }
  return { x: 620, y: 956, scale: 0.9 };
};

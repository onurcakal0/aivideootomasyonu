import React from "react";
import { useCurrentFrame } from "remotion";
import { EnvironmentStage } from "../components/EnvironmentStage";
import { getLighting, type CharacterAnchor } from "./lighting";
import type { EnvironmentProps } from "./types";
import { Clouds, Glow, Plate, Sky } from "./parts";
import { noise } from "../components/timeline";
import { hexAlpha, world } from "../theme";

/**
 * Apartman cephesi, dışarıdan. Karakterin yaşadığı tek pencere sıcak ışıkla
 * vurgulanır; kapı zili ve posta kutusu kapı yanındadır.
 */
export const HomeExteriorEnv: React.FC<EnvironmentProps> = ({
  timeOfDay = "night",
  atmosphere = "none",
  cameraMove = "slow_zoom_in",
  children,
  focusX,
}) => {
  const frame = useCurrentFrame();
  const lighting = getLighting(timeOfDay);
  const lampsOn = lighting.lampsOn;

  // karakterin dairesi: üst kat, soldan 3. pencere
  const heroPulse = 0.84 + 0.16 * Math.sin(frame / 22);

  return (
    <EnvironmentStage
      timeOfDay={timeOfDay}
      atmosphere={atmosphere}
      cameraMove={cameraMove}
      focusX={focusX}
      backgroundLayer={
        <Plate>
          <Sky lighting={lighting} id="home" />
          {!lighting.stars ? <Clouds frame={frame} lighting={lighting} count={4} /> : null}
          {/* komşu bina siluetleri */}
          <rect x={-100} y={420} width={420} height={700} fill="#11151E" />
          <rect x={1620} y={360} width={420} height={760} fill="#11151E" />
          <Glow x={960} y={520} r={700} color={lighting.keyLight} opacity={lighting.stars ? 0.1 : 0.3} id="homehz" />
        </Plate>
      }
      midgroundLayer={
        <Plate>
          {/* cephe */}
          <rect x={300} y={190} width={1320} height={760} fill="#1C212C" />
          <rect x={300} y={190} width={1320} height={16} fill="#272D3A" />
          {/* kat ayrım çizgileri */}
          {[400, 610, 820].map((y) => (
            <rect key={y} x={300} y={y} width={1320} height={6} fill="#151A23" />
          ))}

          {/* pencereler */}
          {new Array(3).fill(0).map((_, row) =>
            new Array(5).fill(0).map((__, col) => {
              const x = 360 + col * 250;
              const y = 236 + row * 210;
              const isHero = row === 0 && col === 2;
              const lit =
                isHero || noise(row * 13 + col * 4.7) < lighting.windowLitRatio + 0.18;
              const warm = isHero ? world.warm.lamp : world.warm.bulb;
              return (
                <g key={`${row}-${col}`}>
                  <rect
                    x={x}
                    y={y}
                    width={160}
                    height={128}
                    rx={4}
                    fill={
                      lit
                        ? hexAlpha(warm, isHero ? 0.72 * heroPulse : 0.4)
                        : hexAlpha("#0E1015", 0.92)
                    }
                  />
                  <rect x={x + 76} y={y} width={8} height={128} fill="#1C212C" />
                  <rect
                    x={x}
                    y={y}
                    width={160}
                    height={128}
                    rx={4}
                    fill="none"
                    stroke="#2B313E"
                    strokeWidth={8}
                  />
                  {isHero ? (
                    <>
                      <Glow x={x + 80} y={y + 64} r={240} color={world.warm.lamp} opacity={0.4 * heroPulse} id="hero" />
                      {/* içeride gezinen bir siluet */}
                      <rect
                        x={x + 46 + Math.sin(frame / 50) * 22}
                        y={y + 44}
                        width={30}
                        height={84}
                        rx={14}
                        fill="#2A1A10"
                        opacity={0.55}
                      />
                    </>
                  ) : null}
                </g>
              );
            }),
          )}

          {/* giriş */}
          <rect x={820} y={820} width={280} height={130} fill="#161B24" />
          <rect x={886} y={700} width={150} height={250} rx={6} fill="#0E1015" />
          <rect x={886} y={700} width={150} height={250} rx={6} fill="none" stroke="#2B313E" strokeWidth={8} />
          <circle cx={1012} cy={830} r={7} fill={world.warm.bulb} />
          {/* kapı üstü lamba */}
          <path d="M930 686 L992 686 L978 656 L944 656 Z" fill={lampsOn ? world.warm.bulb : "#2A2F3C"} />
          {lampsOn ? <Glow x={961} y={690} r={190} color={world.warm.bulb} opacity={0.45} id="porch" /> : null}

          {/* zil paneli */}
          <rect x={1056} y={742} width={44} height={74} rx={6} fill="#2B313E" />
          {new Array(6).fill(0).map((_, i) => (
            <circle
              key={i}
              cx={1068 + (i % 2) * 20}
              cy={758 + Math.floor(i / 2) * 22}
              r={5}
              fill={i === 2 ? world.drama : "#4A5162"}
            />
          ))}

          {/* posta kutusu */}
          <g transform="translate(762 806)">
            <rect x={0} y={0} width={64} height={86} rx={8} fill="#2B313E" />
            <rect x={10} y={22} width={44} height={7} rx={3.5} fill="#0E1015" />
            <rect x={28} y={86} width={8} height={58} fill="#2B313E" />
          </g>

          {/* basamaklar ve zemin */}
          <rect x={-100} y={944} width={2120} height={30} fill="#232936" />
          <rect x={-100} y={974} width={2120} height={160} fill="#171C25" />
          <rect x={846} y={918} width={230} height={28} fill="#2B313E" />
        </Plate>
      }
      foregroundLayer={
        <Plate>
          {/* ön bahçe çiti */}
          {new Array(26).fill(0).map((_, i) => (
            <rect key={i} x={-60 + i * 82} y={1000} width={16} height={120} rx={6} fill="#0B0D12" />
          ))}
          <rect x={-100} y={1022} width={2120} height={14} fill="#0B0D12" />
          {/* köşe çalısı */}
          <ellipse cx={120} cy={1030} rx={230} ry={130} fill="#0A1410" />
          <ellipse cx={1800} cy={1046} rx={210} ry={120} fill="#0A1410" />
        </Plate>
      }
    >
      {children}
    </EnvironmentStage>
  );
};

export const homeExteriorAnchor = (): CharacterAnchor => ({
  x: 1240,
  y: 962,
  scale: 0.78,
});

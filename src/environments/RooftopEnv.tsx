import React from "react";
import { EnvironmentStage } from "../components/EnvironmentStage";
import { Clouds, Glow, Plate } from "./parts";
import { useWorld } from "./useWorld";
import { getLighting, type CharacterAnchor } from "./lighting";
import { mix, type WorldPalette } from "../themes/themePresets";
import { noise } from "../components/timeline";
import type { EnvironmentProps } from "./types";

const Skyline: React.FC<{ c: WorldPalette; base: number; fill: string; seed: number; tall: number; lit: boolean }> = ({
  c, base, fill, seed, tall, lit,
}) => (
  <g>
    {new Array(15).fill(0).map((_, i) => {
      const w = 90 + noise(seed + i) * 110;
      const h = 90 + noise(seed + i * 5) * tall;
      const x = i * 142 - 120;
      return (
        <g key={i}>
          <rect x={x} y={base - h} width={w} height={h + 200} fill={fill} />
          {new Array(Math.floor(h / 46)).fill(0).map((__, k) => (
            <rect key={k} x={x + 16} y={base - h + 16 + k * 46} width={w - 32} height={13} fill={lit && noise(seed + i * 13 + k) > 0.55 ? c.light : c.glass} opacity={0.55} />
          ))}
        </g>
      );
    })}
  </g>
);

/** Bina çatısı: geniş ufuk, korkuluk, havalandırma, antende savrulan bez. */
export const RooftopEnv: React.FC<EnvironmentProps> = ({
  timeOfDay = "sunset",
  children,
  ...stage
}) => {
  const { frame, c, night } = useWorld(timeOfDay);
  const lighting = getLighting(timeOfDay);
  const gust = Math.sin(frame / 7) * 14 + Math.sin(frame / 17) * 10;

  return (
    <EnvironmentStage
      {...stage}
      themed
      timeOfDay={timeOfDay}
      backgroundLayer={
        <Plate>
          <defs>
            <linearGradient id="roof-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={c.skyTop} />
              <stop offset="72%" stopColor={c.skyBottom} />
            </linearGradient>
          </defs>
          <rect x={-200} y={-200} width={2320} height={1500} fill="url(#roof-sky)" />
          <Glow x={1320} y={night ? 220 : 600} r={420} color={night ? "#C9D4FF" : c.light} opacity={0.5} id="roofsun" />
          <circle cx={1320} cy={night ? 220 : 600} r={night ? 44 : 96} fill={night ? "#E4E9FF" : c.light} />
          <Clouds frame={frame * 2} lighting={lighting} count={5} />
          <Skyline c={c} base={760} fill={mix(c.wallAlt, c.skyBottom, 0.65)} seed={8} tall={190} lit={night} />
          <Skyline c={c} base={850} fill={mix(c.wallAlt, c.skyBottom, 0.3)} seed={63} tall={150} lit={night} />
        </Plate>
      }
      midgroundLayer={
        <Plate>
          <rect x={-100} y={850} width={2120} height={340} fill={c.floor} />
          {/* korkuluk */}
          <path d="M-100 700 H2020 M-100 790 H2020" stroke={c.line} strokeWidth={13} />
          {new Array(18).fill(0).map((_, i) => (
            <path key={i} d={`M${i * 124 - 80} 696 V884`} stroke={c.line} strokeWidth={9} />
          ))}
          <rect x={-100} y={878} width={2120} height={42} fill={c.wallAlt} />
          {/* havalandırma kutusu */}
          <rect x={150} y={760} width={310} height={210} rx={10} fill={c.metal} stroke={c.line} strokeWidth={4} />
          <circle cx={305} cy={864} r={72} fill={c.wallAlt} stroke={c.line} strokeWidth={4} />
          <g transform={`rotate(${frame * 14} 305 864)`} stroke={c.metal} strokeWidth={18} strokeLinecap="round">
            <path d="M305 804 V924 M245 864 H365" />
          </g>
          {/* anten ve rüzgârda savrulan bez */}
          <path d="M1650 960 V250 M1600 300 H1700 M1615 350 H1685" stroke={c.line} strokeWidth={9} />
          <path d={`M1654 262 Q1730 ${250 + gust} 1810 ${276 - gust * 0.5} L1800 ${340 + gust * 0.4} Q1725 ${312 - gust} 1654 332 Z`} fill={c.alert} />
        </Plate>
      }
      foregroundLayer={
        <Plate>
          {new Array(9).fill(0).map((_, i) => {
            const x = ((frame * (22 + noise(i) * 18) + noise(i * 5) * 2200) % 2400) - 240;
            const y = 180 + noise(i * 11) * 760;
            return <path key={i} d={`M${x} ${y} q70 -8 150 0`} fill="none" stroke="#FFFFFF" strokeOpacity={0.22} strokeWidth={3} strokeLinecap="round" />;
          })}
        </Plate>
      }
    >
      {children}
    </EnvironmentStage>
  );
};

export const rooftopAnchor = (): CharacterAnchor => ({ x: 960, y: 1020, scale: 0.94 });

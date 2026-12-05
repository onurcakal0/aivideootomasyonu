import React from "react";
import { EnvironmentStage } from "../components/EnvironmentStage";
import { Clouds, Glow, Plate } from "./parts";
import { useWorld } from "./useWorld";
import { getLighting, type CharacterAnchor, type TimeOfDay } from "./lighting";
import { mix } from "../themes/themePresets";
import { noise } from "../components/timeline";
import type { EnvironmentProps } from "./types";

const Tree: React.FC<{ x: number; y: number; size: number; trunk: string; leaf: string; leaf2: string; sway: number }> = ({
  x, y, size, trunk, leaf, leaf2, sway,
}) => (
  <g transform={`translate(${x} ${y}) scale(${size})`}>
    <path d="M-18 0 L-12 -250 L12 -250 L18 0 Z" fill={trunk} />
    <path d="M0 -170 L-60 -240 M0 -200 L55 -270" stroke={trunk} strokeWidth={12} strokeLinecap="round" />
    <g transform={`rotate(${sway} 0 -250)`}>
      <circle cx={-70} cy={-300} r={92} fill={leaf} />
      <circle cx={75} cy={-310} r={100} fill={leaf} />
      <circle cx={0} cy={-390} r={110} fill={leaf2} />
      <circle cx={0} cy={-285} r={90} fill={leaf2} />
    </g>
  </g>
);

/** Park: ağaçlar, patika, bank ve geriden geçen yaya gölgeleri. "autumn" sonbahar. */
export const ParkBenchEnv: React.FC<EnvironmentProps> = ({
  timeOfDay = "day",
  variant = "summer",
  children,
  ...stage
}) => {
  const { frame, c, night } = useWorld(timeOfDay);
  const lighting = getLighting(timeOfDay as TimeOfDay);
  const autumn = variant === "autumn";
  const leaf = autumn ? mix(c.warm, c.foliage, 0.28) : c.foliage;
  const leaf2 = autumn ? mix(c.warm, c.light, 0.32) : c.foliageAlt;
  const sway = (k: number) => Math.sin(frame / 31 + k) * 1.8;
  const sunX = { morning: 380, day: 960, sunset: 1560, night: 1460 }[timeOfDay];
  const sunY = { morning: 360, day: 170, sunset: 430, night: 180 }[timeOfDay];

  return (
    <EnvironmentStage
      {...stage}
      themed
      timeOfDay={timeOfDay}
      backgroundLayer={
        <Plate>
          <defs>
            <linearGradient id="park-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={c.skyTop} />
              <stop offset="100%" stopColor={c.skyBottom} />
            </linearGradient>
          </defs>
          <rect x={-200} y={-200} width={2320} height={1500} fill="url(#park-sky)" />
          <Glow x={sunX} y={sunY} r={300} color={night ? "#C9D4FF" : c.light} opacity={0.55} id="parksun" />
          <circle cx={sunX} cy={sunY} r={night ? 46 : 70} fill={night ? "#E4E9FF" : c.light} />
          <Clouds frame={frame} lighting={lighting} count={4} />
          <path d="M-100 720 Q300 560 760 690 T1500 650 T2020 690 V1000 H-100 Z" fill={mix(c.foliage, c.skyBottom, 0.5)} />
          {[170, 520, 1340, 1760].map((x, i) => (
            <Tree key={x} x={x} y={780} size={0.62} trunk={mix(c.furniture, c.skyBottom, 0.35)} leaf={mix(leaf, c.skyBottom, 0.35)} leaf2={mix(leaf2, c.skyBottom, 0.35)} sway={sway(i)} />
          ))}
        </Plate>
      }
      midgroundLayer={
        <Plate>
          <rect x={-100} y={760} width={2120} height={420} fill={mix(c.foliageAlt, c.floor, 0.35)} />
          <path d="M-100 940 Q500 870 960 890 T2020 880 V1030 Q1400 1000 960 1030 T-100 1090 Z" fill={c.floor} />
          {/* geriden geçen yayaların gölgeleri */}
          {[0, 1].map((i) => {
            const x = ((frame * (2.2 + i) + i * 900) % 2300) - 150;
            const px = i ? 1920 - x : x;
            return (
              <g key={i} opacity={0.3} fill={c.line} transform={`translate(${px} 830)`}>
                <circle cx={0} cy={-122} r={20} />
                <path d="M-22 -98 H22 L16 -40 L28 14 H14 L0 -24 L-14 14 H-28 L-16 -40 Z" />
              </g>
            );
          })}
          <Tree x={250} y={940} size={1.2} trunk={c.furniture} leaf={leaf} leaf2={leaf2} sway={sway(5)} />
          {/* bank */}
          <g stroke={c.line} strokeWidth={4} fill={c.furnitureAlt}>
            {[700, 744, 788].map((y) => (
              <rect key={y} x={690} y={y} width={540} height={30} rx={10} />
            ))}
            <rect x={670} y={852} width={580} height={34} rx={12} />
            <path d="M715 690 V970 M1205 690 V970" stroke={c.line} strokeWidth={18} />
          </g>
          {/* sokak lambası */}
          <path d="M1650 950 V430 q0 -40 -50 -40" fill="none" stroke={c.line} strokeWidth={14} />
          <circle cx={1590} cy={404} r={26} fill={night || timeOfDay === "sunset" ? c.light : c.glass} stroke={c.line} strokeWidth={4} />
          {night ? <Glow x={1590} y={410} r={380} color={c.light} opacity={0.4} id="parklamp" /> : null}
        </Plate>
      }
      foregroundLayer={
        <Plate>
          {new Array(autumn ? 22 : 7).fill(0).map((_, i) => {
            const y = ((frame * (1.6 + noise(i) * 2) + noise(i * 3) * 1200) % 1250) - 80;
            const x = noise(i * 7) * 1920 + Math.sin(frame / 20 + i) * 40;
            return <ellipse key={i} cx={x} cy={y} rx={13} ry={7} fill={leaf2} opacity={0.85} transform={`rotate(${frame * 3 + i * 40} ${x} ${y})`} />;
          })}
          <path d="M-100 1080 Q200 990 420 1080 Z M1520 1080 Q1760 980 2020 1080 Z" fill={leaf} />
        </Plate>
      }
    >
      {children}
    </EnvironmentStage>
  );
};

export const parkBenchAnchor = (): CharacterAnchor => ({ x: 960, y: 1015, scale: 0.94 });

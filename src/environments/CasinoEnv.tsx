import React from "react";
import { EnvironmentStage } from "../components/EnvironmentStage";
import { Glow, LightCone, Plate } from "./parts";
import { useWorld } from "./useWorld";
import { mix, type WorldPalette } from "../themes/themePresets";
import { noise } from "../components/timeline";
import type { CharacterAnchor } from "./lighting";
import type { EnvironmentProps } from "./types";

const FELT = "#14594C";

const ChipStack: React.FC<{ c: WorldPalette; x: number; base: number; count: number; color: string }> = ({ c, x, base, count, color }) => (
  <g>
    {new Array(count).fill(0).map((_, i) => (
      <g key={i}>
        <rect x={x - 34 + noise(x + i) * 5} y={base - (i + 1) * 15} width={68} height={15} rx={7} fill={color} stroke={c.line} strokeWidth={3} />
        <rect x={x - 8} y={base - (i + 1) * 15 + 2} width={16} height={11} fill={c.paper} />
      </g>
    ))}
  </g>
);

const SlotMachine: React.FC<{ c: WorldPalette; x: number; frame: number; jackpot: boolean }> = ({ c, x, frame, jackpot }) => {
  const spinning = jackpot && frame < 20;
  const flash = Math.floor(frame / 5) % 2 === 0;
  return (
    <g>
      <rect x={x} y={360} width={360} height={600} rx={46} fill={c.alert} stroke={c.line} strokeWidth={6} />
      <rect x={x + 30} y={390} width={300} height={80} rx={22} fill={flash ? c.light : c.warm} stroke={c.line} strokeWidth={4} />
      <text x={x + 180} y={446} textAnchor="middle" fontSize={44} fontWeight={900} fill={c.line}>JACKPOT</text>
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x={x + 34 + i * 100} y={510} width={92} height={150} rx={10} fill={c.paper} stroke={c.line} strokeWidth={4} />
          <text x={x + 80 + i * 100} y={618} textAnchor="middle" fontSize={96} fontWeight={900} fill={c.alert}>
            {spinning ? 1 + Math.floor(noise(frame + i * 9) * 9) : jackpot ? 7 : [3, 7, 1][i]}
          </text>
        </g>
      ))}
      <rect x={x + 60} y={720} width={240} height={50} rx={18} fill={c.line} />
      <path d={`M${x + 360} 620 h46 v-150`} fill="none" stroke={c.metal} strokeWidth={20} strokeLinecap="round" />
      <circle cx={x + 406} cy={460} r={30} fill={c.warm} stroke={c.line} strokeWidth={4} />
    </g>
  );
};

/** Kumarhane: "roulette" rulet masası, "poker", "slots" makine sırası, "chips" fiş kuleleri. */
export const CasinoEnv: React.FC<EnvironmentProps> = ({
  timeOfDay = "night",
  variant = "roulette",
  children,
  ...stage
}) => {
  const { frame, c } = useWorld(timeOfDay);
  const wall = mix(c.wall, "#0B1A18", 0.55);
  const neon = ["#F2A33A", "#E8556A", "#58D6C0"];

  return (
    <EnvironmentStage
      {...stage}
      themed
      timeOfDay={timeOfDay}
      backgroundLayer={
        <Plate>
          <rect x={-100} y={-100} width={2120} height={1300} fill={wall} />
          {new Array(16).fill(0).map((_, i) => (
            <rect key={i} x={i * 130 - 40} y={-100} width={56} height={1040} fill="#000000" opacity={0.14} />
          ))}
          {/* neon tabela */}
          <rect x={700} y={140} width={520} height={150} rx={75} fill="none" stroke={neon[0]} strokeWidth={12} />
          <text x={960} y={244} textAnchor="middle" fontSize={86} fontWeight={900} letterSpacing={10} fill={neon[0]} opacity={noise(Math.floor(frame / 4)) > 0.92 ? 0.4 : 1}>CASINO</text>
          <Glow x={960} y={215} r={420} color={neon[0]!} opacity={0.28} id="casneon" />
          {new Array(30).fill(0).map((_, i) => (
            <circle key={i} cx={i * 68 - 20} cy={70} r={11} fill={neon[(i + Math.floor(frame / 7)) % 3]} />
          ))}
          {variant === "slots"
            ? null
            : [140, 400, 1360, 1620].map((x, i) => (
                <g key={x} opacity={0.55}>
                  <rect x={x} y={460} width={170} height={420} rx={26} fill={c.furniture} />
                  <rect x={x + 24} y={510} width={122} height={90} rx={10} fill={neon[i % 3]} />
                </g>
              ))}
        </Plate>
      }
      midgroundLayer={
        <Plate>
          <rect x={-100} y={930} width={2120} height={260} fill={mix(c.floor, "#3A1420", 0.55)} />
          {new Array(24).fill(0).map((_, i) => (
            <path key={i} d={`M${i * 96 - 120} 1000 l48 -34 l48 34 l-48 34 Z`} fill={c.warm} opacity={0.2} />
          ))}
          {variant === "slots" ? [280, 780, 1280].map((x) => <SlotMachine key={x} c={c} x={x} frame={frame} jackpot />) : null}
          {variant === "slots" ? null : (
            <>
              <LightCone x={960} y={-40} topWidth={160} bottomWidth={1200} height={960} color={c.light} opacity={0.22} id="caslamp" />
            </>
          )}
        </Plate>
      }
      midgroundFrontLayer={
        variant === "slots" ? undefined : (
          <Plate>
            <ellipse cx={960} cy={1040} rx={640} ry={40} fill="#000000" opacity={0.35} />
            <path d="M360 850 Q960 790 1560 850 L1640 930 Q960 990 280 930 Z" fill={FELT} stroke={c.line} strokeWidth={6} />
            <path d="M280 930 Q960 990 1640 930 L1640 975 Q960 1038 280 975 Z" fill={c.furniture} stroke={c.line} strokeWidth={6} />
            {variant === "roulette" ? (
              <g transform="translate(960 862) scale(1 0.36)">
                <circle r={200} fill={c.furnitureAlt} stroke={c.line} strokeWidth={8} />
                <g transform={`rotate(${frame * 7})`}>
                  {new Array(24).fill(0).map((_, i) => {
                    const a = (i / 24) * Math.PI * 2;
                    const b = ((i + 1) / 24) * Math.PI * 2;
                    return <path key={i} d={`M0 0 L${Math.cos(a) * 168} ${Math.sin(a) * 168} A168 168 0 0 1 ${Math.cos(b) * 168} ${Math.sin(b) * 168} Z`} fill={i === 0 ? "#2E8B57" : i % 2 ? "#B8323E" : "#17191C"} />;
                  })}
                  <circle r={76} fill={c.metal} stroke={c.line} strokeWidth={6} />
                </g>
                <circle cx={Math.cos(-frame / 3.2) * 146} cy={Math.sin(-frame / 3.2) * 146} r={17} fill="#FFFFFF" />
              </g>
            ) : null}
            {variant === "poker"
              ? [-2, -1, 0, 1, 2].map((i) => (
                  <g key={i} transform={`translate(${960 + i * 92} ${868 + Math.abs(i) * 7}) rotate(${i * 7})`}>
                    <rect x={-34} y={-50} width={68} height={96} rx={8} fill={c.paper} stroke={c.line} strokeWidth={4} />
                    <text y={14} textAnchor="middle" fontSize={44} fontWeight={800} fill={i % 2 ? "#B8323E" : "#17191C"}>{["2♣", "7♦", "4♠", "9♥", "3♣"][i + 2]}</text>
                  </g>
                ))
              : null}
            {(variant === "chips" ? [480, 590, 700, 810, 920, 1030, 1140, 1250, 1360, 1470] : [520, 610, 1330, 1420]).map((x, i) => {
              const target = variant === "chips" ? 6 + Math.floor(noise(i * 3) * 12) : 3 + (i % 3) * 2;
              const count = variant === "chips" ? Math.min(target, 1 + Math.floor(frame / (3 + (i % 3)))) : target;
              return <ChipStack key={x} c={c} x={x} base={918} count={count} color={[c.alert, c.warm, c.cool][i % 3]!} />;
            })}
          </Plate>
        )
      }
    >
      {children}
    </EnvironmentStage>
  );
};

export const casinoAnchor = (): CharacterAnchor => ({ x: 960, y: 1020, scale: 0.98 });

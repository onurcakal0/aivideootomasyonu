import React from "react";
import { EnvironmentStage } from "../components/EnvironmentStage";
import { Glow, Plate } from "./parts";
import { useWorld } from "./useWorld";
import { mix, type WorldPalette } from "../themes/themePresets";
import { noise } from "../components/timeline";
import type { CharacterAnchor } from "./lighting";
import type { EnvironmentProps } from "./types";

const Shelf: React.FC<{ c: WorldPalette; x: number; width: number; seed: number }> = ({ c, x, width, seed }) => {
  const goods = [c.warm, c.cool, c.alert, c.foliageAlt, c.light, c.furnitureAlt];
  return (
    <g>
      <rect x={x} y={230} width={width} height={690} fill={c.wallAlt} />
      {[0, 1, 2, 3].map((row) => {
        const base = 380 + row * 170;
        let cursor = x + 14;
        const items: React.ReactNode[] = [];
        for (let i = 0; cursor < x + width - 60; i++) {
          const a = noise(seed + row * 31 + i);
          const w = 34 + Math.floor(a * 36);
          const h = 62 + Math.floor(noise(seed + i * 7 + row) * 62);
          const fill = goods[Math.floor(noise(seed + i * 3 + row * 11) * goods.length)] ?? c.warm;
          items.push(
            <g key={i}>
              <rect x={cursor} y={base - h} width={w} height={h} rx={a > 0.55 ? w / 3 : 4} fill={fill} opacity={0.9} />
              <rect x={cursor + 5} y={base - h * 0.62} width={w - 10} height={h * 0.26} fill={c.paper} opacity={0.75} />
            </g>,
          );
          cursor += w + 8;
        }
        return (
          <g key={row}>
            {items}
            <rect x={x} y={base} width={width} height={16} fill={c.metal} />
            <rect x={x + 40} y={base + 2} width={60} height={12} fill={c.paper} />
          </g>
        );
      })}
    </g>
  );
};

/** Süpermarket: "aisle" raf koridoru, "checkout" kasa sırası. */
export const MarketAisleEnv: React.FC<EnvironmentProps> = ({
  timeOfDay = "day",
  variant = "aisle",
  children,
  ...stage
}) => {
  const { frame, c } = useWorld(timeOfDay);
  const checkout = variant === "checkout";

  return (
    <EnvironmentStage
      {...stage}
      themed
      timeOfDay={timeOfDay}
      backgroundLayer={
        <Plate>
          <rect x={-100} y={-100} width={2120} height={1300} fill={c.wall} />
          {[240, 760, 1280].map((x) => (
            <g key={x}>
              <rect x={x} y={86} width={400} height={30} rx={12} fill={c.light} />
              <Glow x={x + 200} y={100} r={330} color={c.light} opacity={0.3} id={`mk${x}`} />
            </g>
          ))}
          <Shelf c={c} x={60} width={580} seed={3} />
          <Shelf c={c} x={680} width={560} seed={41} />
          <Shelf c={c} x={1280} width={580} seed={97} />
          <rect x={800} y={150} width={320} height={64} rx={8} fill={c.alert} />
          <text x={960} y={196} textAnchor="middle" fontSize={40} fontWeight={800} fill="#FFFFFF">
            {checkout ? "KASA 3" : "REYON 7"}
          </text>
        </Plate>
      }
      midgroundLayer={
        <Plate>
          <rect x={-100} y={920} width={2120} height={280} fill={c.floor} />
          {new Array(11).fill(0).map((_, i) => (
            <path key={i} d={`M${i * 192} 920 L${(i - 5) * 340 + 960} 1180`} stroke={c.floorAlt} strokeWidth={4} />
          ))}
          <path d="M-100 1000 H2020" stroke={c.floorAlt} strokeWidth={4} />
        </Plate>
      }
      midgroundFrontLayer={
        checkout ? (
          <Plate>
            <rect x={300} y={872} width={1320} height={50} rx={10} fill={c.line} />
            {[0, 1, 2, 3, 4].map((i) => {
              const x = 360 + ((i * 250 + frame * 2.2) % 1180);
              return <rect key={i} x={x} y={826 - (i % 2) * 26} width={70} height={50 + (i % 2) * 26} rx={8} fill={[c.warm, c.cool, c.light, c.alert, c.foliageAlt][i]} />;
            })}
            <rect x={300} y={920} width={1320} height={260} fill={c.furniture} />
            <rect x={300} y={920} width={1320} height={18} fill={mix(c.furniture, "#FFFFFF", 0.25)} />
          </Plate>
        ) : undefined
      }
      foregroundLayer={
        checkout ? undefined : (
          <Plate>
            <rect x={-130} y={430} width={250} height={750} fill={c.furniture} />
            <rect x={1810} y={430} width={250} height={750} fill={c.furniture} />
            {[560, 760, 960].map((y) => (
              <path key={y} d={`M-130 ${y} H120 M1810 ${y} H2060`} stroke={c.metal} strokeWidth={18} />
            ))}
          </Plate>
        )
      }
    >
      {children}
    </EnvironmentStage>
  );
};

export const marketAisleAnchor = (): CharacterAnchor => ({ x: 960, y: 1025, scale: 1 });

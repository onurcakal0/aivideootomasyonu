import React from "react";
import { useCurrentFrame } from "remotion";
import { EnvironmentStage } from "../components/EnvironmentStage";
import { getLighting, type CharacterAnchor } from "./lighting";
import type { EnvironmentProps } from "./types";
import { BuildingRow, Clouds, Glow, Plate, Sky } from "./parts";
import { noise } from "../components/timeline";
import { hexAlpha, world } from "../theme";

/** Uzaktaki caddede akan trafik ışığı çizgileri. */
const TrafficStreaks: React.FC<{ frame: number; y: number }> = ({
  frame,
  y,
}) => (
  <g>
    {new Array(16).fill(0).map((_, i) => {
      const seed = noise(i * 4.7);
      const dir = seed > 0.5 ? 1 : -1;
      const speed = 160 + seed * 260;
      const span = 2200;
      const t = ((frame / 30) * speed + seed * span) % span;
      const x = dir > 0 ? t - 150 : 1920 - t + 150;
      const color = dir > 0 ? world.warm.lamp : world.drama;
      const lane = y + (seed > 0.5 ? 0 : 13);
      return (
        <rect
          key={i}
          x={x}
          y={lane}
          width={46 + seed * 70}
          height={4}
          rx={2}
          fill={color}
          opacity={0.42 + seed * 0.4}
        />
      );
    })}
  </g>
);

/**
 * Şehir silueti: üç derinlikte apartman ve gökdelen sırası, rastgele yanıp
 * sönen pencereler, uzakta akan trafik ve saate göre bulut veya yıldızlar.
 * Karakter en öndeki çatıda durur.
 */
export const CitySkylineEnv: React.FC<EnvironmentProps> = ({
  timeOfDay = "night",
  atmosphere = "none",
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
          <Sky lighting={lighting} id="city" />
          {!lighting.stars ? (
            <Clouds frame={frame} lighting={lighting} count={6} />
          ) : null}
          {/* ufuk parıltısı */}
          <Glow
            x={1180}
            y={640}
            r={620}
            color={lighting.keyLight}
            opacity={lighting.stars ? 0.16 : 0.4}
            id="cityhorizon"
          />
          <BuildingRow
            lighting={lighting}
            frame={frame}
            depth={0.2}
            baseY={760}
            seed={3}
            count={14}
          />
        </Plate>
      }
      midgroundLayer={
        <Plate>
          <BuildingRow
            lighting={lighting}
            frame={frame}
            depth={0.6}
            baseY={880}
            seed={17}
            count={10}
          />
          <TrafficStreaks frame={frame} y={884} />
          {/* karakterin üzerinde durduğu çatı */}
          <rect x={-100} y={900} width={2120} height={200} fill={world.shadow.deep} />
          <rect x={-100} y={900} width={2120} height={10} fill={world.shadow.soft} />
          {/* çatı korkuluğu */}
          {new Array(26).fill(0).map((_, i) => (
            <rect
              key={i}
              x={-60 + i * 78}
              y={862}
              width={9}
              height={40}
              fill={world.shadow.soft}
              opacity={0.75}
            />
          ))}
          <rect x={-100} y={856} width={2120} height={9} fill={world.shadow.soft} opacity={0.75} />
          {/* havalandırma kutusu */}
          <rect x={1500} y={820} width={190} height={82} rx={8} fill={world.shadow.mid} />
          <rect x={1524} y={796} width={44} height={28} rx={6} fill={world.shadow.soft} />
        </Plate>
      }
      foregroundLayer={
        <Plate>
          {/* çatının ön kenarı — karakterin önünde, koyu siluet */}
          <rect x={-200} y={1066} width={2320} height={200} fill="#07080D" />
          {/* kenarlardaki yakın bina siluetleri çerçeve yapar */}
          <rect x={-120} y={0} width={210} height={1080} fill="#07080D" />
          <rect x={1840} y={0} width={220} height={1080} fill="#07080D" />
          <rect
            x={0}
            y={0}
            width={1920}
            height={260}
            fill={`url(#topfade-city)`}
          />
          <defs>
            <linearGradient id="topfade-city" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={hexAlpha("#000000", 0.55)} />
              <stop offset="100%" stopColor={hexAlpha("#000000", 0)} />
            </linearGradient>
          </defs>
        </Plate>
      }
    >
      {children}
    </EnvironmentStage>
  );
};

export const citySkylineAnchor = (): CharacterAnchor => ({
  x: 700,
  y: 908,
  scale: 0.84,
});

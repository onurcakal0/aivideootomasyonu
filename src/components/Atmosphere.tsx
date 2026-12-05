import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import type { Atmosphere as AtmosphereKind, Lighting } from "../environments/lighting";
import { STAGE_WIDTH, STAGE_HEIGHT } from "../environments/lighting";
import { noise } from "./timeline";
import { hexAlpha, world } from "../theme";

type Props = {
  kind: AtmosphereKind;
  lighting: Lighting;
  /** Parçacık yoğunluğu çarpanı. */
  density?: number;
};

/* ------------------------------------------------------------------ *
 * Yağmur — çapraz, iki hızda, deterministik
 * ------------------------------------------------------------------ */

const Rain: React.FC<{ frame: number; count: number; color: string }> = ({
  frame,
  count,
  color,
}) => (
  <svg
    width="100%"
    height="100%"
    viewBox={`0 0 ${STAGE_WIDTH} ${STAGE_HEIGHT}`}
    preserveAspectRatio="none"
    style={{ position: "absolute", inset: 0 }}
  >
    {new Array(count).fill(0).map((_, i) => {
      const lane = noise(i * 3.1);
      const speed = 520 + lane * 680;
      const length = 36 + lane * 60;
      const x0 = lane * (STAGE_WIDTH + 400) - 200;
      // düşerken 18° yatıklık
      const travel = ((frame / 30) * speed + noise(i * 7.7) * 1400) % 1400;
      const y = travel - 200;
      const x = x0 + travel * 0.32;
      return (
        <line
          key={i}
          x1={x}
          y1={y}
          x2={x - length * 0.32}
          y2={y - length}
          stroke={color}
          strokeWidth={1 + lane * 1.6}
          strokeLinecap="round"
          opacity={0.18 + lane * 0.32}
        />
      );
    })}
  </svg>
);

/* ------------------------------------------------------------------ *
 * Kar — yavaş, salınarak
 * ------------------------------------------------------------------ */

const Snow: React.FC<{ frame: number; count: number }> = ({ frame, count }) => (
  <svg
    width="100%"
    height="100%"
    viewBox={`0 0 ${STAGE_WIDTH} ${STAGE_HEIGHT}`}
    preserveAspectRatio="none"
    style={{ position: "absolute", inset: 0 }}
  >
    {new Array(count).fill(0).map((_, i) => {
      const seed = noise(i * 2.3);
      const depth = 0.35 + seed * 0.65;
      const fall = ((frame / 30) * (40 + seed * 70) + seed * 1300) % 1300;
      const y = fall - 110;
      const drift = Math.sin(frame / (24 + seed * 30) + i) * (18 + seed * 34);
      const x = seed * STAGE_WIDTH + drift;
      return (
        <circle
          key={i}
          cx={x}
          cy={y}
          r={1.6 + depth * 3.4}
          fill="#FFFFFF"
          opacity={0.2 + depth * 0.5}
        />
      );
    })}
  </svg>
);

/* ------------------------------------------------------------------ *
 * Toz zerrecikleri — güneş huzmesinin içinde asılı
 * ------------------------------------------------------------------ */

const DustMotes: React.FC<{
  frame: number;
  count: number;
  color: string;
}> = ({ frame, count, color }) => (
  <svg
    width="100%"
    height="100%"
    viewBox={`0 0 ${STAGE_WIDTH} ${STAGE_HEIGHT}`}
    preserveAspectRatio="none"
    style={{ position: "absolute", inset: 0 }}
  >
    {new Array(count).fill(0).map((_, i) => {
      const seed = noise(i * 5.9);
      const seed2 = noise(i * 1.7 + 11);
      // yavaşça yukarı süzülür, hafif yalpalar
      const t = frame / 30;
      const y =
        STAGE_HEIGHT - ((t * (9 + seed * 16) + seed2 * 1080) % 1180) + 60;
      const x =
        seed * STAGE_WIDTH + Math.sin(t * 0.5 + i) * (22 + seed2 * 40);
      const twinkle = 0.3 + 0.7 * Math.abs(Math.sin(t * 1.1 + i * 2.2));
      return (
        <circle
          key={i}
          cx={x}
          cy={y}
          r={1 + seed2 * 2.6}
          fill={color}
          opacity={(0.1 + seed * 0.32) * twinkle}
        />
      );
    })}
  </svg>
);

/* ------------------------------------------------------------------ *
 * Şehir sisi — yavaş kayan yatay katmanlar
 * ------------------------------------------------------------------ */

const CityFog: React.FC<{ frame: number; tint: string }> = ({
  frame,
  tint,
}) => (
  <>
    {[0, 1, 2].map((i) => {
      const t = frame / 30;
      const shift = ((t * (7 + i * 5)) % 240) - 120;
      return (
        <div
          key={i}
          style={{
            position: "absolute",
            left: -200,
            right: -200,
            top: `${38 + i * 19}%`,
            height: `${16 + i * 9}%`,
            transform: `translateX(${shift}px)`,
            background: `linear-gradient(90deg, ${hexAlpha(
              tint,
              0,
            )} 0%, ${hexAlpha(tint, 0.16 - i * 0.03)} 45%, ${hexAlpha(
              tint,
              0,
            )} 100%)`,
            filter: "blur(34px)",
          }}
        />
      );
    })}
  </>
);

/* ------------------------------------------------------------------ *
 * Ekran parlaması — monitörün odaya vuran titreşimi
 * ------------------------------------------------------------------ */

const ScreenGlow: React.FC<{ frame: number }> = ({ frame }) => {
  // iki farklı frekansın toplamı: CRT gibi düzensiz titrer
  const flicker =
    0.82 +
    0.1 * Math.sin(frame / 2.4) +
    0.08 * noise(Math.floor(frame / 2));
  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(900px 620px at 62% 58%, ${hexAlpha(
          world.cool.screen,
          0.2 * flicker,
        )} 0%, rgba(0,0,0,0) 72%)`,
        mixBlendMode: "screen",
      }}
    />
  );
};

/* ------------------------------------------------------------------ *
 * Dağıtıcı
 * ------------------------------------------------------------------ */

/**
 * Mekânın üstüne binen hava koşulu / partikül katmanı.
 * Hepsi frame'e bağlı deterministik gürültü kullanır, bu yüzden parçalı
 * render'da asla titremez.
 */
export const Atmosphere: React.FC<Props> = ({
  kind,
  lighting,
  density = 1,
}) => {
  const frame = useCurrentFrame();
  if (kind === "none") return null;

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {kind === "rain" ? (
        <>
          <Rain
            frame={frame}
            count={Math.round(150 * density)}
            color={hexAlpha(lighting.keyLight, 0.85)}
          />
          {/* yağmur camın ardını yıkar: hafif soğuk bir perde */}
          <AbsoluteFill
            style={{
              background: `linear-gradient(180deg, ${hexAlpha(
                "#38BDF8",
                0.06,
              )} 0%, rgba(0,0,0,0) 60%)`,
            }}
          />
        </>
      ) : null}

      {kind === "snow" ? (
        <Snow frame={frame} count={Math.round(110 * density)} />
      ) : null}

      {kind === "dust_motes" ? (
        <DustMotes
          frame={frame}
          count={Math.round(90 * density)}
          color={lighting.keyLight}
        />
      ) : null}

      {kind === "city_fog" ? (
        <CityFog frame={frame} tint={lighting.skyMid} />
      ) : null}

      {kind === "screen_glow" ? <ScreenGlow frame={frame} /> : null}

      {kind === "neon_glow" ? (
        <AbsoluteFill
          style={{
            mixBlendMode: "screen",
            opacity: 0.8 + 0.2 * Math.sin(frame / 11),
            background:
              "radial-gradient(42% 46% at 8% 30%, rgba(242,163,58,0.34), transparent 70%), radial-gradient(40% 50% at 94% 52%, rgba(88,214,192,0.28), transparent 70%), radial-gradient(60% 26% at 50% 100%, rgba(232,85,106,0.22), transparent 75%)",
          }}
        />
      ) : null}
    </AbsoluteFill>
  );
};

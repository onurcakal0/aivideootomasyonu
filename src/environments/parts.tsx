import React from "react";
import type { Lighting } from "./lighting";
import { STAGE_WIDTH, STAGE_HEIGHT } from "./lighting";
import { hexAlpha, world } from "../theme";
import { noise } from "../components/timeline";

/** Mekânların ortak tam ekran SVG kabı. */
export const Plate: React.FC<{
  children?: React.ReactNode;
  style?: React.CSSProperties;
}> = ({ children, style }) => (
  <svg
    width="100%"
    height="100%"
    viewBox={`0 0 ${STAGE_WIDTH} ${STAGE_HEIGHT}`}
    preserveAspectRatio="xMidYMid slice"
    style={{ position: "absolute", inset: 0, ...style }}
  >
    {children}
  </svg>
);

/* ------------------------------------------------------------------ *
 * Gökyüzü
 * ------------------------------------------------------------------ */

export const Sky: React.FC<{ lighting: Lighting; id: string }> = ({
  lighting,
  id,
}) => (
  <>
    <defs>
      <linearGradient id={`sky-${id}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={lighting.skyTop} />
        <stop offset="58%" stopColor={lighting.skyMid} />
        <stop offset="100%" stopColor={lighting.skyBottom} />
      </linearGradient>
    </defs>
    <rect
      x={-200}
      y={-200}
      width={STAGE_WIDTH + 400}
      height={STAGE_HEIGHT + 400}
      fill={`url(#sky-${id})`}
    />
    {lighting.stars
      ? new Array(80).fill(0).map((_, i) => {
          const sx = noise(i * 1.7) * STAGE_WIDTH;
          const sy = noise(i * 4.3) * 520;
          const r = 0.8 + noise(i * 9.1) * 1.8;
          return (
            <circle
              key={i}
              cx={sx}
              cy={sy}
              r={r}
              fill="#FFFFFF"
              opacity={0.25 + noise(i * 2.9) * 0.6}
            />
          );
        })
      : null}
  </>
);

/** Yavaşça süzülen bulutlar. */
export const Clouds: React.FC<{
  frame: number;
  lighting: Lighting;
  count?: number;
}> = ({ frame, lighting, count = 5 }) => (
  <>
    {new Array(count).fill(0).map((_, i) => {
      const seed = noise(i * 6.1);
      const y = 70 + seed * 320;
      const w = 280 + seed * 420;
      const speed = 5 + seed * 9;
      const x = (((frame / 30) * speed + seed * 2400) % (STAGE_WIDTH + 900)) - 450;
      return (
        <g key={i} opacity={0.1 + seed * 0.16}>
          <ellipse cx={x} cy={y} rx={w / 2} ry={38 + seed * 26} fill={lighting.keyLight} />
          <ellipse cx={x + w * 0.22} cy={y - 20} rx={w / 3.4} ry={30} fill={lighting.keyLight} />
        </g>
      );
    })}
  </>
);

/* ------------------------------------------------------------------ *
 * Binalar
 * ------------------------------------------------------------------ */

/**
 * Bir sıra bina silueti. `depth` arttıkça renk gökyüzüne yaklaşır, böylece
 * katmanlar arasında hava perspektifi oluşur.
 */
export const BuildingRow: React.FC<{
  lighting: Lighting;
  frame: number;
  /** 0 = en uzak, 1 = en yakın. */
  depth: number;
  baseY: number;
  seed: number;
  count?: number;
}> = ({ lighting, frame, depth, baseY, seed, count = 11 }) => {
  const fill = depth < 0.4 ? "#1A1F2C" : depth < 0.75 ? "#141821" : world.shadow.deep;

  return (
    <g>
      {new Array(count).fill(0).map((_, i) => {
        const r = noise(i * 3.7 + seed);
        const r2 = noise(i * 8.3 + seed * 2);
        const w = 90 + r * 190;
        const h = 180 + r2 * (420 * (0.5 + depth));
        const x = (i / count) * (STAGE_WIDTH + 240) - 120 + r * 40;
        const y = baseY - h;
        const cols = Math.max(2, Math.floor(w / 42));
        const rows = Math.max(3, Math.floor(h / 54));

        return (
          <g key={i}>
            <rect x={x} y={y} width={w} height={h} fill={fill} />
            {/* çatı detayı */}
            {r2 > 0.62 ? (
              <rect x={x + w * 0.4} y={y - 38} width={10} height={38} fill={fill} />
            ) : null}
            {/* pencereler — bir kısmı yanar, birkaçı yavaşça sönüp yanar */}
            {new Array(cols * rows).fill(0).map((__, k) => {
              const cx = k % cols;
              const cy = Math.floor(k / cols);
              const lit = noise(i * 100 + k * 7.3 + seed);
              if (lit > lighting.windowLitRatio) return null;
              const blink = noise(i * 13 + k) > 0.93;
              const on = blink
                ? Math.sin(frame / (14 + (k % 7) * 4)) > -0.2
                : true;
              if (!on) return null;
              return (
                <rect
                  key={k}
                  x={x + 12 + cx * ((w - 24) / cols)}
                  y={y + 16 + cy * ((h - 28) / rows)}
                  width={Math.max(6, (w - 24) / cols - 12)}
                  height={Math.max(8, (h - 28) / rows - 20)}
                  fill={lit > lighting.windowLitRatio * 0.6 ? world.warm.bulb : world.cool.screen}
                  opacity={0.35 + (1 - depth) * 0.1 + noise(k + i) * 0.35}
                />
              );
            })}
          </g>
        );
      })}
    </g>
  );
};

/* ------------------------------------------------------------------ *
 * Işık
 * ------------------------------------------------------------------ */

/** Sokak lambası / abajur konisi. */
export const LightCone: React.FC<{
  x: number;
  y: number;
  topWidth: number;
  bottomWidth: number;
  height: number;
  color: string;
  opacity?: number;
  id: string;
}> = ({ x, y, topWidth, bottomWidth, height, color, opacity = 0.3, id }) => (
  <>
    <defs>
      <linearGradient id={`cone-${id}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={hexAlpha(color, opacity)} />
        <stop offset="100%" stopColor={hexAlpha(color, 0)} />
      </linearGradient>
    </defs>
    <path
      d={`M${x - topWidth / 2} ${y} L${x + topWidth / 2} ${y} L${
        x + bottomWidth / 2
      } ${y + height} L${x - bottomWidth / 2} ${y + height} Z`}
      fill={`url(#cone-${id})`}
    />
  </>
);

/** Pencereden içeri çapraz düşen gün ışığı huzmesi. */
export const SunShaft: React.FC<{
  x: number;
  y: number;
  width: number;
  length: number;
  angle: number;
  color: string;
  opacity: number;
  id: string;
}> = ({ x, y, width, length, angle, color, opacity, id }) => (
  <>
    <defs>
      <linearGradient id={`shaft-${id}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={hexAlpha(color, opacity)} />
        <stop offset="70%" stopColor={hexAlpha(color, opacity * 0.35)} />
        <stop offset="100%" stopColor={hexAlpha(color, 0)} />
      </linearGradient>
    </defs>
    <g transform={`rotate(${angle} ${x} ${y})`}>
      <path
        d={`M${x - width / 2} ${y} L${x + width / 2} ${y} L${
          x + width * 1.1
        } ${y + length} L${x - width * 0.6} ${y + length} Z`}
        fill={`url(#shaft-${id})`}
      />
    </g>
  </>
);

/** Bir ışık kaynağının çevreye yaydığı yumuşak parıltı. */
export const Glow: React.FC<{
  x: number;
  y: number;
  r: number;
  color: string;
  opacity?: number;
  id: string;
}> = ({ x, y, r, color, opacity = 0.5, id }) => (
  <>
    <defs>
      <radialGradient id={`glow-${id}`}>
        <stop offset="0%" stopColor={hexAlpha(color, opacity)} />
        <stop offset="100%" stopColor={hexAlpha(color, 0)} />
      </radialGradient>
    </defs>
    <circle cx={x} cy={y} r={r} fill={`url(#glow-${id})`} />
  </>
);

/* ------------------------------------------------------------------ *
 * Ortak iç mekân parçaları
 * ------------------------------------------------------------------ */

/** Dışarısı görünen pencere: çerçeve, cam, manzara ve ışık. */
export const Window: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
  lighting: Lighting;
  id: string;
  frame: number;
  /** Camın ardında şehir silueti çizilsin mi? */
  cityOutside?: boolean;
  panes?: number;
}> = ({ x, y, w, h, lighting, id, frame, cityOutside = true, panes = 2 }) => (
  <g>
    <defs>
      <linearGradient id={`win-${id}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={lighting.skyTop} />
        <stop offset="60%" stopColor={lighting.skyMid} />
        <stop offset="100%" stopColor={lighting.skyBottom} />
      </linearGradient>
      <clipPath id={`winclip-${id}`}>
        <rect x={x} y={y} width={w} height={h} rx={6} />
      </clipPath>
    </defs>

    <rect x={x} y={y} width={w} height={h} rx={6} fill={`url(#win-${id})`} />

    <g clipPath={`url(#winclip-${id})`}>
      {lighting.stars
        ? new Array(26).fill(0).map((_, i) => (
            <circle
              key={i}
              cx={x + noise(i * 2.1 + Number(id.length)) * w}
              cy={y + noise(i * 5.5) * h * 0.6}
              r={1.4}
              fill="#FFF"
              opacity={0.4 + noise(i) * 0.5}
            />
          ))
        : null}
      {cityOutside ? (
        <g opacity={0.9}>
          {new Array(7).fill(0).map((_, i) => {
            const r = noise(i * 4.1 + x);
            const bw = w / 7;
            const bh = h * (0.22 + r * 0.46);
            return (
              <g key={i}>
                <rect
                  x={x + i * bw}
                  y={y + h - bh}
                  width={bw - 6}
                  height={bh}
                  fill="#11151E"
                  opacity={0.92}
                />
                {new Array(4).fill(0).map((__, k) =>
                  noise(i * 17 + k * 3.3) < lighting.windowLitRatio + 0.2 ? (
                    <rect
                      key={k}
                      x={x + i * bw + 7}
                      y={y + h - bh + 12 + k * 26}
                      width={bw - 22}
                      height={12}
                      fill={world.warm.bulb}
                      opacity={0.5 + 0.4 * Math.sin(frame / 30 + i + k)}
                    />
                  ) : null,
                )}
              </g>
            );
          })}
        </g>
      ) : null}
    </g>

    {/* kayıt çubukları */}
    {new Array(Math.max(0, panes - 1)).fill(0).map((_, i) => (
      <rect
        key={i}
        x={x + ((i + 1) * w) / panes - 4}
        y={y}
        width={8}
        height={h}
        fill={world.shadow.mid}
      />
    ))}
    <rect x={x} y={y + h / 2 - 4} width={w} height={8} fill={world.shadow.mid} />

    {/* çerçeve */}
    <rect
      x={x}
      y={y}
      width={w}
      height={h}
      rx={6}
      fill="none"
      stroke={world.shadow.soft}
      strokeWidth={12}
    />
  </g>
);

/** Masa lambası / abajur: gövde + ampul + koni. */
export const DeskLamp: React.FC<{
  x: number;
  baseY: number;
  height: number;
  on: boolean;
  id: string;
  frame: number;
}> = ({ x, baseY, height, on, id, frame }) => {
  const flicker = on ? 0.88 + 0.12 * Math.sin(frame / 7) : 0;
  return (
    <g>
      <ellipse cx={x} cy={baseY} rx={30} ry={9} fill={world.shadow.soft} />
      <rect x={x - 4} y={baseY - height} width={8} height={height} fill={world.shadow.soft} />
      <path
        d={`M${x - 42} ${baseY - height} L${x + 42} ${baseY - height} L${
          x + 26
        } ${baseY - height - 44} L${x - 26} ${baseY - height - 44} Z`}
        fill={on ? world.warm.lamp : world.shadow.soft}
        opacity={on ? 0.9 : 1}
      />
      {on ? (
        <>
          <LightCone
            x={x}
            y={baseY - height}
            topWidth={84}
            bottomWidth={300}
            height={height}
            color={world.warm.bulb}
            opacity={0.34 * flicker}
            id={`lamp-${id}`}
          />
          <Glow
            x={x}
            y={baseY - height + 6}
            r={150}
            color={world.warm.bulb}
            opacity={0.3 * flicker}
            id={`lampglow-${id}`}
          />
        </>
      ) : null}
    </g>
  );
};

/** Duvar saati; yelkovanı gerçek zamanlı döner. */
export const WallClock: React.FC<{
  x: number;
  y: number;
  r: number;
  frame: number;
}> = ({ x, y, r, frame }) => {
  const minute = (frame / 30) * 6; // saniyede 6°
  const hour = minute / 12 + 40;
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill="#F3F4F6" opacity={0.9} />
      <circle cx={x} cy={y} r={r} fill="none" stroke={world.shadow.deep} strokeWidth={5} />
      {new Array(12).fill(0).map((_, i) => {
        const a = (i / 12) * Math.PI * 2;
        return (
          <circle
            key={i}
            cx={x + Math.sin(a) * (r - 9)}
            cy={y - Math.cos(a) * (r - 9)}
            r={1.8}
            fill={world.shadow.deep}
          />
        );
      })}
      <line
        x1={x}
        y1={y}
        x2={x + Math.sin((hour * Math.PI) / 180) * r * 0.5}
        y2={y - Math.cos((hour * Math.PI) / 180) * r * 0.5}
        stroke={world.shadow.deep}
        strokeWidth={5}
        strokeLinecap="round"
      />
      <line
        x1={x}
        y1={y}
        x2={x + Math.sin((minute * Math.PI) / 180) * r * 0.76}
        y2={y - Math.cos((minute * Math.PI) / 180) * r * 0.76}
        stroke={world.shadow.deep}
        strokeWidth={3.4}
        strokeLinecap="round"
      />
      <circle cx={x} cy={y} r={4} fill={world.drama} />
    </g>
  );
};

/** Kahve kupası ve yükselen buhar. */
export const CoffeeCup: React.FC<{
  x: number;
  baseY: number;
  frame: number;
  scale?: number;
}> = ({ x, baseY, frame, scale = 1 }) => (
  <g transform={`translate(${x} ${baseY}) scale(${scale})`}>
    {[0, 1, 2].map((i) => {
      const t = (frame / 30) * 26 + i * 30;
      const rise = (t % 90) + 10;
      return (
        <path
          key={i}
          d={`M${-10 + i * 10} ${-48} q${Math.sin(t / 9) * 12} ${-rise / 2} 0 ${-rise}`}
          fill="none"
          stroke="#FFFFFF"
          strokeWidth={4}
          strokeLinecap="round"
          opacity={Math.max(0, 0.26 - rise / 420)}
        />
      );
    })}
    <path d="M-26 -46 L-20 0 L20 0 L26 -46 Z" fill="#E7E9EE" />
    <path d="M26 -38 q18 10 0 24" fill="none" stroke="#E7E9EE" strokeWidth={6} />
    <ellipse cx={0} cy={-46} rx={26} ry={7} fill="#3A2318" />
  </g>
);

/** Ev bitkisi. */
export const Plant: React.FC<{ x: number; baseY: number; scale?: number }> = ({
  x,
  baseY,
  scale = 1,
}) => (
  <g transform={`translate(${x} ${baseY}) scale(${scale})`}>
    <path d="M-30 0 L-22 -70 L22 -70 L30 0 Z" fill="#7C4A32" />
    {[-1, -0.5, 0, 0.5, 1].map((d, i) => (
      <path
        key={i}
        d={`M0 -70 q${d * 70} ${-60 - i * 14} ${d * 50} ${-130 - i * 10}`}
        fill="none"
        stroke="#2F6B45"
        strokeWidth={13}
        strokeLinecap="round"
      />
    ))}
  </g>
);

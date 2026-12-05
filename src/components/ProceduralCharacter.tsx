import React from "react";
import { spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { CharacterConfig } from "../types/episode";
import { useThemePreset } from "../themes/ThemeContext";
import { mix } from "../themes/themePresets";
import { noise, voiceEnergy } from "./timeline";

/** Çizim alanı: figür ayaklarını `GROUND` çizgisine basar. */
export const CHAR_W = 340;
export const CHAR_H = 620;
const CX = CHAR_W / 2;
const GROUND = 598;

const SKIN: Record<CharacterConfig["skinTone"], string> = {
  porcelain: "#F6D9C4",
  light: "#EBC19E",
  medium: "#D29A70",
  tan: "#AD7250",
  deep: "#714733",
};

type Build = { head: number; shoulder: number; hip: number; torso: number; leg: number; stoop: number };

const BUILDS: Record<CharacterConfig["silhouette"], Build> = {
  slim: { head: 52, shoulder: 92, hip: 70, torso: 158, leg: 204, stoop: 0 },
  broad: { head: 55, shoulder: 140, hip: 104, torso: 166, leg: 192, stoop: 0 },
  tall: { head: 50, shoulder: 100, hip: 74, torso: 176, leg: 242, stoop: 0 },
  elderly: { head: 52, shoulder: 96, hip: 80, torso: 148, leg: 176, stoop: 11 },
  child: { head: 56, shoulder: 72, hip: 60, torso: 104, leg: 120, stoop: 0 },
};

type Point = [number, number];

/** Konturlu, yuvarlak uçlu uzuv. */
const Limb: React.FC<{ points: Point[]; width: number; color: string; line: string }> = ({
  points,
  width,
  color,
  line,
}) => {
  const d = points.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  const common = { d, fill: "none", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <>
      <path {...common} stroke={line} strokeWidth={width + 7} />
      <path {...common} stroke={color} strokeWidth={width} />
    </>
  );
};

/** Açıyla uzuv ucu: 0° aşağı, +90° ileri (sağ). */
const polar = ([x, y]: Point, angle: number, length: number): Point => [
  x + Math.sin((angle * Math.PI) / 180) * length,
  y + Math.cos((angle * Math.PI) / 180) * length,
];

type Props = {
  config: CharacterConfig;
  /** Piksel yüksekliği. */
  height: number;
  facing?: "left" | "right";
  speaking?: boolean;
  opacity?: number;
  seed?: number;
};

export const ProceduralCharacter: React.FC<Props> = ({
  config,
  height,
  facing = "right",
  speaking = false,
  opacity = 1,
  seed = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const preset = useThemePreset();
  const line = preset.characterOutline;
  const id = `${config.id}-${seed}`;

  const b = BUILDS[config.silhouette];
  const pose = config.pose;
  const expression = config.expression;
  const sitting = pose === "sitting";
  const back = pose === "turning_back";
  const walking = pose === "walking";

  const skin = SKIN[config.skinTone];
  const outfit = config.outfit;
  const coatWhite = "#F4F6F8";
  const body = outfit === "doctor_coat" ? coatWhite : config.outfitColor;
  const bodyShade = mix(body, "#000000", 0.18);
  const pants = outfit === "doctor_coat" ? "#3D4A5C" : mix(config.outfitColor, "#1B1F2A", 0.68);
  const shoe = mix(pants, "#000000", 0.45);
  const hair = config.hairColor;

  const step = walking ? Math.sin((frame / fps) * Math.PI * 2.4 + seed) : 0;
  const breathe = Math.sin((frame / fps) * Math.PI * 0.85 + seed) * 2.4;
  const bob = walking ? Math.abs(step) * -7 : 0;

  const legSeat = sitting ? b.leg * 0.5 : b.leg;
  const hipY = GROUND - legSeat + bob;
  const shoulderY = hipY - b.torso + breathe * 0.5;
  const headCy = shoulderY - b.head - 10 + breathe * 0.4;
  const headCx = CX + b.stoop * 2.1;

  const sh = b.shoulder / 2;
  const hp = b.hip / 2;
  const armW = config.silhouette === "broad" ? 30 : config.silhouette === "child" ? 20 : 24;
  const legW = armW + 7;
  const upper = b.torso * 0.52;
  const lower = b.torso * 0.5;

  /* ---- bacaklar ---- */
  const leg = (side: -1 | 1): Point[] => {
    const hip: Point = [CX + side * hp * 0.55, hipY - 4];
    if (sitting) {
      const knee: Point = [hip[0] + b.leg * 0.4, hipY + 6 + side * 3];
      return [hip, knee, [knee[0] + 6, GROUND - 6]];
    }
    const swing = walking ? side * step * 24 : side * 3;
    const knee = polar(hip, swing, b.leg * 0.5);
    const bend = walking ? Math.max(0, -side * step) * 26 : 0;
    return [hip, knee, polar(knee, swing - bend, b.leg * 0.5 - 8)];
  };

  /* ---- kollar ---- */
  const arm = (side: -1 | 1): Point[] => {
    const start: Point = [CX + side * (sh - 8), shoulderY + 22];
    const front = side === 1;
    let a1 = side * 9 + breathe * 0.6;
    let a2 = side * 4;
    if (walking) {
      a1 = -side * step * 28;
      a2 = a1 + 14;
    } else if (pose === "holding_object" && front) {
      a1 = 26;
      a2 = 108;
    } else if (pose === "holding_object") {
      a1 = -4;
      a2 = 78;
    } else if (pose === "pointing" && front) {
      a1 = 78;
      a2 = 94 + Math.sin(frame / 6) * 2;
    } else if (sitting) {
      a1 = front ? 18 : -2;
      a2 = front ? 70 : 62;
    } else if (expression === "shocked" && !back) {
      a1 = side * 34;
      a2 = side * 118;
    }
    const elbow = polar(start, a1, upper);
    return [start, elbow, polar(elbow, a2, lower)];
  };

  const sleeve = outfit === "tshirt" ? skin : body;
  const Arm: React.FC<{ side: -1 | 1 }> = ({ side }) => {
    const pts = arm(side);
    const [s, e, h] = pts as [Point, Point, Point];
    return (
      <>
        <Limb points={pts} width={armW} color={sleeve} line={line} />
        {outfit === "tshirt" ? (
          <Limb points={[s, [s[0] + (e[0] - s[0]) * 0.55, s[1] + (e[1] - s[1]) * 0.55]]} width={armW + 4} color={body} line={line} />
        ) : null}
        <circle cx={h[0]} cy={h[1]} r={armW * 0.58} fill={skin} stroke={line} strokeWidth={3.5} />
        {pose === "pointing" && side === 1 ? (
          <Limb points={[h, [h[0] + 22, h[1] - 2]]} width={8} color={skin} line={line} />
        ) : null}
      </>
    );
  };

  /* ---- gövde ---- */
  const longHem = outfit === "coat" || outfit === "doctor_coat";
  const hemY = longHem && !sitting ? hipY + b.leg * 0.42 : hipY + 6;
  const hemHalf = longHem ? hp + 16 : hp;
  const torsoPath = `M${CX - sh} ${shoulderY + 26} Q${CX - sh} ${shoulderY} ${CX - sh + 28} ${shoulderY - 2}
    L${CX + sh - 28} ${shoulderY - 2} Q${CX + sh} ${shoulderY} ${CX + sh} ${shoulderY + 26}
    L${CX + hemHalf} ${hemY} Q${CX} ${hemY + 10} ${CX - hemHalf} ${hemY} Z`;
  const shift = 6; // üç çeyrek bakış: ön detaylar bakılan yöne kayar
  const fx = CX + shift;

  const front = () => {
    const stroke = { stroke: line, strokeWidth: 3.5, strokeLinejoin: "round" as const };
    switch (outfit) {
      case "hoodie":
        return (
          <>
            <path d={`M${fx - 26} ${shoulderY} Q${fx} ${shoulderY + 34} ${fx + 26} ${shoulderY}`} fill="none" {...stroke} />
            <path d={`M${fx - 10} ${shoulderY + 24} v36 M${fx + 10} ${shoulderY + 24} v30`} fill="none" stroke={coatWhite} strokeWidth={4} strokeLinecap="round" />
            <path d={`M${fx - hp * 0.6} ${hipY - 44} L${fx + hp * 0.6} ${hipY - 44} L${fx + hp * 0.75} ${hipY - 8} L${fx - hp * 0.75} ${hipY - 8} Z`} fill={bodyShade} {...stroke} />
          </>
        );
      case "suit":
        return (
          <>
            <path d={`M${fx - 24} ${shoulderY - 2} L${fx} ${shoulderY + 76} L${fx + 24} ${shoulderY - 2} Z`} fill={coatWhite} {...stroke} />
            <path d={`M${fx - 6} ${shoulderY + 8} L${fx + 6} ${shoulderY + 8} L${fx + 9} ${shoulderY + 58} L${fx} ${shoulderY + 70} L${fx - 9} ${shoulderY + 58} Z`} fill={preset.world.alert} {...stroke} />
            <path d={`M${fx - 24} ${shoulderY - 2} L${fx - 32} ${shoulderY + 44} L${fx} ${shoulderY + 82} L${fx + 32} ${shoulderY + 44} L${fx + 24} ${shoulderY - 2}`} fill="none" {...stroke} />
            <circle cx={fx} cy={shoulderY + 104} r={5} fill={line} />
          </>
        );
      case "coat":
        return (
          <>
            <path d={`M${fx - 28} ${shoulderY - 2} L${fx} ${shoulderY + 52} L${fx + 28} ${shoulderY - 2}`} fill={bodyShade} {...stroke} />
            <path d={`M${fx} ${shoulderY + 52} L${fx} ${hemY + 6}`} fill="none" {...stroke} />
            <rect x={CX - hp - 6} y={hipY - 30} width={b.hip + 12} height={14} rx={4} fill={bodyShade} {...stroke} />
          </>
        );
      case "uniform":
        return (
          <>
            <path d={`M${fx - 22} ${shoulderY - 2} L${fx} ${shoulderY + 26} L${fx + 22} ${shoulderY - 2}`} fill={bodyShade} {...stroke} />
            <path d={`M${fx} ${shoulderY + 26} V${hipY - 12}`} fill="none" {...stroke} />
            <rect x={CX - sh + 4} y={shoulderY + 4} width={34} height={11} rx={3} fill={preset.world.warm} {...stroke} />
            <rect x={CX + sh - 38} y={shoulderY + 4} width={34} height={11} rx={3} fill={preset.world.warm} {...stroke} />
            <circle cx={fx + sh * 0.45} cy={shoulderY + 50} r={11} fill={preset.world.light} {...stroke} />
            <rect x={CX - hp} y={hipY - 18} width={b.hip} height={16} fill={shoe} {...stroke} />
          </>
        );
      case "doctor_coat":
        return (
          <>
            <path d={`M${fx - 22} ${shoulderY - 2} L${fx} ${shoulderY + 70} L${fx + 22} ${shoulderY - 2} Z`} fill={config.outfitColor} {...stroke} />
            <path d={`M${fx} ${shoulderY + 70} V${hemY + 4}`} fill="none" {...stroke} />
            <path d={`M${fx - 24} ${shoulderY + 2} C${fx - 44} ${shoulderY + 76} ${fx - 6} ${shoulderY + 104} ${fx + 2} ${shoulderY + 82} M${fx + 24} ${shoulderY + 2} L${fx + 28} ${shoulderY + 58}`} fill="none" stroke="#2C3542" strokeWidth={6} strokeLinecap="round" />
            <circle cx={fx + 28} cy={shoulderY + 66} r={9} fill="#AAB4C0" {...stroke} />
            <rect x={fx + sh * 0.2} y={hipY - 24} width={28} height={30} rx={3} fill="none" {...stroke} />
          </>
        );
      case "jacket":
        return (
          <>
            <path d={`M${fx - 20} ${shoulderY - 2} L${fx - 12} ${hipY + 2} L${fx + 12} ${hipY + 2} L${fx + 20} ${shoulderY - 2} Z`} fill={coatWhite} {...stroke} />
            <path d={`M${fx - 20} ${shoulderY - 2} l-18 30 l22 10 M${fx + 20} ${shoulderY - 2} l18 30 l-22 10`} fill="none" {...stroke} />
          </>
        );
      case "tshirt":
        return <path d={`M${fx - 20} ${shoulderY - 1} Q${fx} ${shoulderY + 22} ${fx + 20} ${shoulderY - 1}`} fill={skin} {...stroke} />;
    }
  };

  /* ---- yüz ---- */
  const r = b.head;
  const blink = (frame + Math.floor(noise(seed + 3) * 90)) % 94 < 4;
  const energy = voiceEnergy(frame, speaking, seed);
  const ex = headCx + 8;
  const eyeY = headCy + 2;
  const eyeR = expression === "shocked" ? 8.5 : 6;
  const eyeH = blink ? 1.4 : expression === "tired" ? eyeR * 0.45 : eyeR;
  const brow: Record<CharacterConfig["expression"], [number, number]> = {
    // [dış uç y, iç uç y] — göze göre
    neutral: [-17, -17],
    shocked: [-23, -25],
    worried: [-13, -23],
    smirk: [-16, -18],
    angry: [-23, -11],
    tired: [-13, -13],
  };
  const [outer, inner] = brow[expression];
  const my = headCy + r * 0.5;

  const mouth = () => {
    const stroke = { fill: "none", stroke: line, strokeWidth: 4.5, strokeLinecap: "round" as const };
    if (speaking && energy > 0.12) {
      return <ellipse cx={ex} cy={my} rx={9 + energy * 4} ry={3 + energy * 11} fill="#5A2330" stroke={line} strokeWidth={3} />;
    }
    switch (expression) {
      case "shocked":
        return <ellipse cx={ex} cy={my + 2} rx={9} ry={13} fill="#5A2330" stroke={line} strokeWidth={3} />;
      case "worried":
        return <path d={`M${ex - 14} ${my + 5} Q${ex} ${my - 7} ${ex + 14} ${my + 5}`} {...stroke} />;
      case "smirk":
        return <path d={`M${ex - 14} ${my + 3} Q${ex + 4} ${my + 8} ${ex + 18} ${my - 8}`} {...stroke} />;
      case "angry":
        return <path d={`M${ex - 14} ${my + 3} L${ex + 14} ${my + 1}`} {...stroke} strokeWidth={6} />;
      case "tired":
        return <path d={`M${ex - 10} ${my + 2} L${ex + 10} ${my + 4}`} {...stroke} />;
      case "neutral":
        return <path d={`M${ex - 11} ${my} Q${ex} ${my + 6} ${ex + 11} ${my}`} {...stroke} />;
    }
  };

  const hairStroke = { fill: hair, stroke: line, strokeWidth: 4, strokeLinejoin: "round" as const };
  const hx = headCx;
  const hy = headCy;

  const hairBehind = () => {
    if (config.hairStyle === "long") {
      return <path d={`M${hx - r - 8} ${hy - 6} Q${hx - r - 22} ${hy + r * 1.7} ${hx - r + 4} ${hy + r * 1.75} L${hx + r - 4} ${hy + r * 1.75} Q${hx + r + 22} ${hy + r * 1.7} ${hx + r + 8} ${hy - 6} Z`} {...hairStroke} />;
    }
    if (config.hairStyle === "bun") return <circle cx={hx - r * 0.35} cy={hy - r - 12} r={r * 0.42} {...hairStroke} />;
    if (config.hairStyle === "hijab") {
      return <path d={`M${hx} ${hy - r - 14} C${hx - r - 30} ${hy - r - 8} ${hx - r - 14} ${hy + r * 0.8} ${hx - r - 28} ${shoulderY + 48} Q${hx} ${shoulderY + 76} ${hx + r + 28} ${shoulderY + 48} C${hx + r + 14} ${hy + r * 0.8} ${hx + r + 30} ${hy - r - 8} ${hx} ${hy - r - 14} Z`} {...hairStroke} />;
    }
    return null;
  };

  const cap = `M${hx - r - 3} ${hy + 2} C${hx - r - 8} ${hy - r - 26} ${hx + r + 8} ${hy - r - 26} ${hx + r + 3} ${hy - 4}`;

  const hairFront = () => {
    if (back) {
      // arkadan: yüzün tamamı saçla (veya örtüyle) kapanır
      if (config.hairStyle === "bald") return null;
      return <ellipse cx={hx} cy={hy - 4} rx={r + 3} ry={r + (config.hairStyle === "short" ? 0 : 5)} {...hairStroke} />;
    }
    switch (config.hairStyle) {
      case "short":
        return <path d={`${cap} Q${hx + r * 0.5} ${hy - r * 0.42} ${hx - r * 0.2} ${hy - r * 0.55} Q${hx - r * 0.82} ${hy - r * 0.4} ${hx - r - 3} ${hy + 2} Z`} {...hairStroke} />;
      case "messy":
        return <path d={`M${hx - r - 6} ${hy + 4} L${hx - r - 16} ${hy - r * 0.6} L${hx - r * 0.7} ${hy - r * 0.72} L${hx - r * 0.72} ${hy - r - 24} L${hx - r * 0.2} ${hy - r - 4} L${hx + r * 0.12} ${hy - r - 30} L${hx + r * 0.45} ${hy - r - 4} L${hx + r + 6} ${hy - r - 14} L${hx + r * 0.9} ${hy - r * 0.55} L${hx + r + 8} ${hy - 6} L${hx + r * 0.45} ${hy - r * 0.45} L${hx + r * 0.15} ${hy - r * 0.68} L${hx - r * 0.2} ${hy - r * 0.38} L${hx - r * 0.55} ${hy - r * 0.62} Z`} {...hairStroke} />;
      case "long":
      case "bun":
        return <path d={`${cap} Q${hx + r * 0.2} ${hy - r * 0.3} ${hx + r * 0.05} ${hy - r * 0.72} Q${hx - r * 0.6} ${hy - r * 0.2} ${hx - r - 3} ${hy + 14} Z`} {...hairStroke} />;
      case "curly":
        return (
          <>
            {new Array(11).fill(0).map((_, i) => {
              const a = Math.PI * (0.96 + (i / 10) * 1.08);
              return <circle key={i} cx={hx + Math.cos(a) * r * 0.94} cy={hy + Math.sin(a) * r * 0.94} r={r * 0.31} {...hairStroke} />;
            })}
          </>
        );
      case "hijab":
        return <path d={`M${hx - r - 4} ${hy + r * 0.5} C${hx - r - 20} ${hy - r - 30} ${hx + r + 20} ${hy - r - 30} ${hx + r + 4} ${hy + r * 0.5} C${hx + r * 0.85} ${hy - r * 0.95} ${hx - r * 0.75} ${hy - r * 0.95} ${hx - r - 4} ${hy + r * 0.5} Z`} {...hairStroke} />;
      case "bald":
        return <path d={`M${hx - r * 0.45} ${hy - r * 0.72} Q${hx - r * 0.1} ${hy - r * 0.9} ${hx + r * 0.2} ${hy - r * 0.8}`} fill="none" stroke="#FFFFFF" strokeOpacity={0.55} strokeWidth={6} strokeLinecap="round" />;
    }
  };

  const accessory = () => {
    const stroke = { stroke: line, strokeWidth: 4, strokeLinejoin: "round" as const };
    switch (config.accessory) {
      case "glasses":
        return back ? null : (
          <g fill="rgba(255,255,255,0.16)" stroke={line} strokeWidth={4}>
            <circle cx={ex - 19} cy={eyeY} r={15} />
            <circle cx={ex + 19} cy={eyeY} r={15} />
            <path d={`M${ex - 4} ${eyeY} h8 M${ex - 34} ${eyeY} L${hx - r} ${eyeY - 4}`} fill="none" />
          </g>
        );
      case "headphones":
        return (
          <>
            <path d={`M${hx - r - 6} ${hy} C${hx - r - 6} ${hy - r - 38} ${hx + r + 6} ${hy - r - 38} ${hx + r + 6} ${hy}`} fill="none" stroke={line} strokeWidth={13} />
            <path d={`M${hx - r - 6} ${hy} C${hx - r - 6} ${hy - r - 38} ${hx + r + 6} ${hy - r - 38} ${hx + r + 6} ${hy}`} fill="none" stroke={preset.world.alert} strokeWidth={6} />
            <rect x={hx - r - 16} y={hy - 16} width={20} height={38} rx={9} fill={preset.world.alert} {...stroke} />
            <rect x={hx + r - 4} y={hy - 16} width={20} height={38} rx={9} fill={preset.world.alert} {...stroke} />
          </>
        );
      case "hat":
        return (
          <>
            <path d={`M${hx - r * 0.86} ${hy - r * 0.62} C${hx - r * 0.82} ${hy - r - 44} ${hx + r * 0.82} ${hy - r - 44} ${hx + r * 0.86} ${hy - r * 0.62} Z`} fill={preset.world.cool} {...stroke} />
            <rect x={hx - r - 18} y={hy - r * 0.68} width={r * 2 + 36} height={14} rx={7} fill={preset.world.cool} {...stroke} />
          </>
        );
      case "scarf":
        return (
          <>
            <path d={`M${hx - 36} ${shoulderY - 12} Q${hx} ${shoulderY + 20} ${hx + 36} ${shoulderY - 12} L${hx + 40} ${shoulderY + 12} Q${hx} ${shoulderY + 44} ${hx - 40} ${shoulderY + 12} Z`} fill={preset.world.alert} {...stroke} />
            <path d={`M${hx + 14} ${shoulderY + 24} l12 70 l24 -6 l-10 -68 Z`} fill={preset.world.alert} {...stroke} />
          </>
        );
      case "backpack":
      case "none":
        return null;
    }
  };

  const backpack = config.accessory === "backpack" ? (
    <rect
      x={back ? CX - sh + 10 : CX - sh - 28}
      y={shoulderY + 14}
      width={back ? b.shoulder - 20 : 56}
      height={b.torso * 0.72}
      rx={22}
      fill={preset.world.warm}
      stroke={line}
      strokeWidth={4}
    />
  ) : null;

  const entry = spring({ frame, fps, config: { damping: 200, stiffness: 140, mass: 0.9 } });
  const fade = Math.max(0, Math.min(1, opacity));
  const smear = (1 - fade) * 7;
  const mirror = facing === "left" ? `translate(${CHAR_W} 0) scale(-1 1)` : undefined;

  return (
    <svg
      width={height * (CHAR_W / CHAR_H)}
      height={height}
      viewBox={`0 0 ${CHAR_W} ${CHAR_H}`}
      style={{
        overflow: "visible",
        opacity: entry * fade,
        transform: `translateY(${(1 - entry) * 20}px)`,
        filter: smear > 0.01 ? `blur(${smear.toFixed(2)}px)` : undefined,
      }}
    >
      <ellipse cx={sitting ? CX + 30 : CX} cy={GROUND + 6} rx={b.shoulder * 0.8} ry={13} fill="#000" opacity={preset.dark ? 0.42 : 0.18} />
      <g transform={mirror} data-character={id}>
        {sitting ? (
          <g fill={preset.world.furniture} stroke={line} strokeWidth={4}>
            <rect x={CX - hp - 22} y={hipY + 10} width={b.hip + 36} height={18} rx={6} />
            <rect x={CX - hp - 12} y={hipY + 28} width={12} height={GROUND - hipY - 26} />
            <rect x={CX + hp - 8} y={hipY + 28} width={12} height={GROUND - hipY - 26} />
          </g>
        ) : null}
        {back ? null : backpack}
        <Arm side={-1} />
        {([-1, 1] as const).map((side) => {
          const pts = leg(side);
          const foot = pts[pts.length - 1] as Point;
          return (
            <g key={side}>
              <Limb points={pts} width={legW} color={pants} line={line} />
              <ellipse cx={foot[0] + (back ? 0 : 12)} cy={foot[1] + 6} rx={26} ry={12} fill={shoe} stroke={line} strokeWidth={3.5} />
            </g>
          );
        })}
        <g transform={`rotate(${b.stoop} ${CX} ${hipY})`}>
          {hairBehind()}
          {/* boyun */}
          <rect x={CX - 14} y={shoulderY - 24} width={28} height={34} fill={mix(skin, "#000000", 0.12)} stroke={line} strokeWidth={3.5} />
          {outfit === "hoodie" ? (
            <path d={`M${CX - sh * 0.7} ${shoulderY + 8} Q${CX} ${shoulderY - 46} ${CX + sh * 0.7} ${shoulderY + 8} Z`} fill={bodyShade} stroke={line} strokeWidth={4} />
          ) : null}
          <path d={torsoPath} fill={body} stroke={line} strokeWidth={4.5} strokeLinejoin="round" />
          {/* gölge yarısı hacim verir */}
          <path d={`M${CX - sh + 6} ${shoulderY + 18} L${CX - hemHalf + 5} ${hemY - 3} L${CX - hemHalf * 0.45} ${hemY + 2} L${CX - sh * 0.55} ${shoulderY + 10} Z`} fill="#000" opacity={0.12} />
          {back ? backpack : front()}
          {config.hairStyle === "hijab" ? null : (
            <>
              <circle cx={hx - r + 3} cy={hy + 8} r={11} fill={skin} stroke={line} strokeWidth={3.5} />
              {back ? <circle cx={hx + r - 3} cy={hy + 8} r={11} fill={skin} stroke={line} strokeWidth={3.5} /> : null}
            </>
          )}
          <ellipse cx={hx} cy={hy} rx={r} ry={r + 4} fill={skin} stroke={line} strokeWidth={4.5} />
          {back ? null : (
            <>
              {[-1, 1].map((s) => (
                <g key={s}>
                  <ellipse cx={ex + s * 19} cy={eyeY} rx={5.5} ry={eyeH} fill={line === "#07080D" ? line : "#1D1A18"} />
                  {!blink && expression !== "tired" ? <circle cx={ex + s * 19 + 2} cy={eyeY - 2} r={1.9} fill="#FFF" /> : null}
                  <path d={`M${ex + s * 31} ${eyeY + outer} L${ex + s * 9} ${eyeY + inner}`} stroke={mix(hair, "#000000", 0.25)} strokeWidth={5.5} strokeLinecap="round" />
                  <ellipse cx={ex + s * 30} cy={eyeY + 18} rx={9} ry={5} fill="#E0705F" opacity={0.28} />
                  {expression === "tired" ? <path d={`M${ex + s * 19 - 8} ${eyeY + 9} q8 5 16 0`} fill="none" stroke={line} strokeOpacity={0.4} strokeWidth={3} /> : null}
                </g>
              ))}
              <path d={`M${ex + 3} ${eyeY + 8} q7 11 -3 14`} fill="none" stroke={mix(skin, "#000000", 0.35)} strokeWidth={4} strokeLinecap="round" />
              {mouth()}
              {config.silhouette === "elderly" ? (
                <path d={`M${ex - 36} ${eyeY - 32} q16 -5 32 0 M${ex - 24} ${my - 4} q-6 10 -2 18`} fill="none" stroke={mix(skin, "#000000", 0.3)} strokeWidth={3} />
              ) : null}
              {expression === "worried" ? <path d={`M${hx - r * 0.7} ${hy - r * 0.15} q-8 14 0 18 q8 -4 0 -18`} fill="#9FD2F2" stroke={line} strokeWidth={2} /> : null}
            </>
          )}
          {hairFront()}
          {accessory()}
          <Arm side={1} />
          {pose === "holding_object" ? (
            (() => {
              const h = arm(1)[2] as Point;
              return (
                <g transform={`rotate(-8 ${h[0]} ${h[1]})`}>
                  <rect x={h[0] - 16} y={h[1] - 52} width={52} height={64} rx={5} fill={preset.world.paper} stroke={line} strokeWidth={4} />
                  <path d={`M${h[0] - 6} ${h[1] - 36} h32 M${h[0] - 6} ${h[1] - 22} h32 M${h[0] - 6} ${h[1] - 8} h20`} stroke={line} strokeOpacity={0.45} strokeWidth={4} />
                  <circle cx={h[0] - 2} cy={h[1] + 4} r={armW * 0.52} fill={skin} stroke={line} strokeWidth={3.5} />
                </g>
              );
            })()
          ) : null}
        </g>
        {config.silhouette === "elderly" && !sitting ? (
          <Limb points={[arm(1)[2] as Point, [CX + sh + 44, GROUND]]} width={9} color={preset.world.furniture} line={line} />
        ) : null}
      </g>
    </svg>
  );
};

/**
 * Arka plan kalabalığı: tek tonlu, yavaşça yer değiştiren siluetler.
 * Koordinatlar 1920×1080 sahne düzlemindedir; `scale` sahne → piksel oranı.
 */
export const Crowd: React.FC<{ count: number; groundY: number; centerX: number; scale: number }> = ({
  count,
  groundY,
  centerX,
  scale,
}) => {
  const frame = useCurrentFrame();
  const preset = useThemePreset();
  const tone = preset.dark ? "#0A0D14" : mix(preset.world.line, preset.world.wall, 0.55);

  return (
    <>
      {new Array(count).fill(0).map((_, i) => {
        const a = noise(i * 5.3 + 1);
        const c = noise(i * 9.7 + 2);
        const h = 270 + a * 90;
        const w = h * 0.34;
        const drift = Math.sin(frame / (46 + c * 40) + i) * 55;
        const x = centerX - 520 + ((i + 0.5) / count) * 1040 + (c - 0.5) * 60 + drift;
        const y = groundY - 100 - c * 45;
        return (
          <svg
            key={i}
            width={w * scale}
            height={h * scale}
            viewBox="0 0 100 294"
            style={{
              position: "absolute",
              left: (x - w / 2) * scale,
              top: (y - h + Math.abs(Math.sin(frame / 9 + i * 2)) * -4) * scale,
              opacity: 0.38 + a * 0.22,
            }}
          >
            <circle cx={50} cy={34} r={30} fill={tone} />
            <path d="M12 190 V100 Q14 68 50 68 Q86 68 88 100 V190 H72 L68 290 H54 L50 205 L46 290 H32 L28 190 Z" fill={tone} />
          </svg>
        );
      })}
    </>
  );
};

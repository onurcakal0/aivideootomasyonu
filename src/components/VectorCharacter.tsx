import React from "react";
import { useCurrentFrame, interpolate, spring, useVideoConfig } from "remotion";
import type { CharacterDef, CharacterPose } from "../types/episode";
import { noise, voiceEnergy } from "./timeline";
import { hexAlpha, theme, world } from "../theme";
import { CharacterHead } from "./CharacterHead";

type Props = {
  character: CharacterDef;
  /** True while this character is the one talking. */
  speaking: boolean;
  seed?: number;
  /** Büst pozunda SVG genişliği; tam boy pozlarda yüksekliği. */
  size?: number;
  /**
   * Büst (webcam çerçevesi) varsayılandır ve eski sahneleri aynen korur.
   * Tam boy pozlar sinematik mekânlar içindir.
   */
  pose?: CharacterPose;
  /**
   * Görünürlük: 1 tam görünür, 0'a yaklaştıkça figür hem saydamlaşır hem de
   * kenarları silikleşir. "GÖRÜNÜRLÜK" serisinin imza efekti.
   */
  opacity?: number;
};

/** Blinks roughly every 2.5–4.5s, deterministically. */
const blinkAmount = (frame: number, seed: number): number => {
  const cycle = 90;
  const phase = Math.floor(frame / cycle);
  const jitter = Math.floor(noise(phase + seed * 11) * 40);
  const blinkStart = phase * cycle + jitter;
  const t = frame - blinkStart;
  if (t < 0 || t > 6) return 0;
  return Math.sin((t / 6) * Math.PI);
};

/* ================================================================== *
 * Büst — webcam / konuşan kafa çerçevesi (varsayılan)
 * ================================================================== */

const BustCharacter: React.FC<{
  character: CharacterDef;
  energy: number;
  blink: number;
  accent: string;
  entry: number;
  breathe: number;
  sway: number;
  size: number;
  seed: number;
}> = ({ character, energy, blink, accent, entry, breathe, sway, size, seed }) => (
  <svg
    width={size * character.scale}
    height={size * character.scale}
    viewBox="0 0 320 320"
    style={{
      transform: `translateX(${character.offsetX}px) translateY(${
        (1 - entry) * 26
      }px) rotate(${sway}deg)`,
      opacity: entry,
      overflow: "visible",
    }}
  >
    <defs>
      <radialGradient id={`glow-${seed}`} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor={hexAlpha(accent, 0.55)} />
        <stop offset="100%" stopColor={hexAlpha(accent, 0)} />
      </radialGradient>
    </defs>

    {/* konuşma halesi */}
    <circle
      cx={160}
      cy={132}
      r={118 + energy * 16}
      fill={`url(#glow-${seed})`}
      opacity={0.25 + energy * 0.5}
    />

    {/* gövde / omuzlar */}
    <g transform={`translate(0 ${breathe * 0.4})`}>
      <path
        d="M52 320 C52 252 100 216 160 216 C220 216 268 252 268 320 Z"
        fill={character.shirt}
      />
      <path d="M160 216 L160 320" stroke="rgba(0,0,0,0.18)" strokeWidth={3} />
      <path
        d="M132 220 L160 250 L188 220"
        fill="none"
        stroke="rgba(255,255,255,0.22)"
        strokeWidth={5}
        strokeLinecap="round"
      />
    </g>

    {/* boyun */}
    <rect x={146} y={192} width={28} height={34} rx={12} fill={character.skin} opacity={0.9} />

    {/* baş */}
    <g transform={`translate(160 ${134 + breathe})`}>
      <CharacterHead
        character={character}
        energy={energy}
        blink={blink}
        accent={accent}
      />
    </g>

    {/* zemin gölgesi */}
    <ellipse
      cx={160}
      cy={318}
      rx={interpolate(energy, [0, 1], [96, 104])}
      ry={10}
      fill="rgba(0,0,0,0.5)"
    />
  </svg>
);

/* ================================================================== *
 * Tam boy pozlar — sinematik mekânlar için
 * ================================================================== */

const BODY_W = 400;
const BODY_H = 560;
const GROUND = 548;

type BodyProps = {
  character: CharacterDef;
  energy: number;
  blink: number;
  accent: string;
  frame: number;
  fps: number;
  pose: CharacterPose;
};

const Limb: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
  fill: string;
  rotate?: number;
  originY?: number;
}> = ({ x, y, w, h, fill, rotate = 0, originY = 0 }) => (
  <rect
    x={x}
    y={y}
    width={w}
    height={h}
    rx={w / 2}
    fill={fill}
    transform={`rotate(${rotate} ${x + w / 2} ${y + originY})`}
  />
);

const FullBody: React.FC<BodyProps> = ({
  character,
  energy,
  blink,
  accent,
  frame,
  fps,
  pose,
}) => {
  const t = frame / fps;
  const breathe = Math.sin(t * Math.PI * 0.9) * 3;
  const skin = character.skin;
  const shirt = character.shirt;
  const trousers = "#2B3140";
  const shoe = "#14161D";

  /* ---------------- sleeping ---------------- */
  if (pose === "sleeping") {
    const chest = Math.sin(t * Math.PI * 0.55) * 4;
    return (
      <>
        {/* yastık */}
        <rect x={40} y={404} width={172} height={88} rx={38} fill="#49536B" />
        {/* yorgan */}
        <path
          d={`M150 ${470 + chest} C180 ${404 + chest} 300 ${400 + chest} 364 ${440 + chest} L372 ${GROUND} L150 ${GROUND} Z`}
          fill={shirt}
        />
        <path
          d={`M168 ${468 + chest} C196 ${418 + chest} 296 ${416 + chest} 352 ${450 + chest}`}
          fill="none"
          stroke="rgba(255,255,255,0.16)"
          strokeWidth={6}
          strokeLinecap="round"
        />
        {/* baş — yastığa gömülü, hafif yana eğik, gözler kapalı */}
        <g transform={`translate(126 418) rotate(-14) scale(0.84)`}>
          <CharacterHead
            character={character}
            energy={energy * 0.25}
            blink={1}
            accent={accent}
          />
        </g>
        {/* uyku nefesi */}
        <g opacity={0.3 + 0.3 * Math.sin(t * 1.4)}>
          <circle cx={206} cy={338 - ((t * 22) % 56)} r={5} fill={accent} />
          <circle cx={226} cy={318 - ((t * 16) % 48)} r={3.4} fill={accent} />
        </g>
      </>
    );
  }

  /* ---------------- sitting_bed ---------------- */
  if (pose === "sitting_bed") {
    return (
      <>
        {/* baldırlar ileri, baldır ucundan aşağı inen bacaklar */}
        <rect x={190} y={394} width={126} height={40} rx={20} fill={trousers} />
        <rect x={212} y={434} width={34} height={92} rx={16} fill={trousers} />
        <rect x={268} y={434} width={34} height={92} rx={16} fill={trousers} />
        <ellipse cx={229} cy={GROUND - 16} rx={26} ry={11} fill={shoe} />
        <ellipse cx={285} cy={GROUND - 16} rx={26} ry={11} fill={shoe} />
        {/* gövde, hafif öne kambur */}
        <g transform={`rotate(7 206 400) translate(0 ${breathe * 0.4})`}>
          <path
            d={`M166 400 C166 320 180 286 206 286 C232 286 246 320 246 400 Z`}
            fill={shirt}
          />
          {/* telefona bakan eller */}
          <Limb x={150} y={316} w={26} h={82} fill={skin} rotate={26} />
          <Limb x={238} y={316} w={26} h={82} fill={skin} rotate={-26} />
          <rect
            x={186}
            y={372}
            width={42}
            height={66}
            rx={7}
            fill="#0E1015"
            stroke={hexAlpha(world.cool.screen, 0.6)}
            strokeWidth={2}
          />
          <rect
            x={191}
            y={377}
            width={32}
            height={56}
            rx={4}
            fill={hexAlpha(world.cool.screen, 0.5 + 0.2 * Math.sin(t * 5))}
          />
          {/* telefonun yüze vuran soğuk ışığı */}
          <ellipse
            cx={206}
            cy={300}
            rx={78}
            ry={60}
            fill={hexAlpha(world.cool.screen, 0.18)}
          />
          {/* boyun + baş, telefona eğik */}
          <rect x={192} y={266} width={28} height={30} rx={12} fill={skin} />
          <g transform={`translate(206 ${216 + breathe}) rotate(12) scale(0.9)`}>
            <CharacterHead character={character} energy={energy} blink={blink} accent={accent} />
          </g>
        </g>
      </>
    );
  }

  /* ---------------- sitting_desk ---------------- */
  if (pose === "sitting_desk") {
    return (
      <>
        {/* sandalye sırtlığı */}
        <rect x={132} y={300} width={24} height={190} rx={12} fill="#232733" />
        <rect x={140} y={470} width={130} height={16} rx={8} fill="#232733" />
        {/* baldırlar ileri */}
        <rect x={196} y={414} width={126} height={42} rx={21} fill={trousers} />
        <rect x={282} y={440} width={38} height={92} rx={17} fill={trousers} />
        <ellipse cx={301} cy={GROUND - 12} rx={28} ry={12} fill={shoe} />
        {/* gövde dik */}
        <g transform={`translate(0 ${breathe * 0.4})`}>
          <path
            d={`M168 420 C168 332 182 296 208 296 C234 296 248 332 248 420 Z`}
            fill={shirt}
          />
          {/* masaya uzanan kollar */}
          <Limb x={150} y={320} w={26} h={96} fill={skin} rotate={34} />
          <Limb x={240} y={320} w={26} h={96} fill={skin} rotate={-34} />
          <rect x={194} y={274} width={28} height={30} rx={12} fill={skin} />
          <g transform={`translate(208 ${224 + breathe})`}>
            <CharacterHead character={character} energy={energy} blink={blink} accent={accent} />
          </g>
        </g>
      </>
    );
  }

  /* ---------------- ayakta duran aile: standing / walking / holding_phone / shocked ---------------- */

  const walk = pose === "walking";
  const swing = walk ? Math.sin(t * Math.PI * 2.4) : 0;
  const bob = walk ? Math.abs(Math.cos(t * Math.PI * 2.4)) * 7 : 0;
  const lean = pose === "shocked" ? -7 : 0;
  const headTilt = pose === "holding_phone" ? 10 : pose === "shocked" ? -6 : 0;

  return (
    <g transform={`translate(0 ${-bob})`}>
      {/* bacaklar */}
      <g>
        <Limb
          x={176}
          y={352}
          w={34}
          h={176}
          fill={trousers}
          rotate={swing * 16}
          originY={4}
        />
        <Limb
          x={214}
          y={352}
          w={34}
          h={176}
          fill={trousers}
          rotate={-swing * 16}
          originY={4}
        />
        <ellipse
          cx={193 + swing * 34}
          cy={GROUND - 6}
          rx={28}
          ry={12}
          fill={shoe}
        />
        <ellipse
          cx={231 - swing * 34}
          cy={GROUND - 6}
          rx={28}
          ry={12}
          fill={shoe}
        />
      </g>

      {/* gövde */}
      <g transform={`rotate(${lean} 200 360) translate(0 ${breathe * 0.5})`}>
        <path
          d="M158 364 C158 262 174 222 200 222 C226 222 242 262 242 364 Z"
          fill={shirt}
        />
        <path
          d="M178 228 L200 254 L222 228"
          fill="none"
          stroke="rgba(255,255,255,0.2)"
          strokeWidth={5}
          strokeLinecap="round"
        />

        {/* kollar */}
        {pose === "holding_phone" ? (
          <>
            <Limb x={146} y={250} w={26} h={92} fill={skin} rotate={18} />
            <Limb x={228} y={250} w={26} h={86} fill={skin} rotate={-44} />
            <g transform="translate(252 236) rotate(-10)">
              <rect
                x={0}
                y={0}
                width={38}
                height={62}
                rx={7}
                fill="#0E1015"
                stroke={hexAlpha(world.cool.screen, 0.6)}
                strokeWidth={2}
              />
              <rect
                x={4}
                y={5}
                width={30}
                height={52}
                rx={4}
                fill={hexAlpha(
                  world.cool.screen,
                  0.5 + 0.2 * Math.sin(t * 5),
                )}
              />
            </g>
            <ellipse
              cx={238}
              cy={224}
              rx={76}
              ry={58}
              fill={hexAlpha(world.cool.screen, 0.16)}
            />
          </>
        ) : pose === "shocked" ? (
          <>
            <Limb x={140} y={248} w={26} h={84} fill={skin} rotate={48} />
            <Limb x={234} y={248} w={26} h={84} fill={skin} rotate={-48} />
          </>
        ) : (
          <>
            <Limb
              x={146}
              y={248}
              w={26}
              h={96}
              fill={skin}
              rotate={10 - swing * 18}
            />
            <Limb
              x={228}
              y={248}
              w={26}
              h={96}
              fill={skin}
              rotate={-10 + swing * 18}
            />
          </>
        )}

        {/* boyun */}
        <rect x={186} y={198} width={28} height={32} rx={12} fill={skin} />

        {/* baş */}
        <g
          transform={`translate(200 ${148 + breathe}) rotate(${headTilt})`}
        >
          <CharacterHead
            character={character}
            energy={energy}
            blink={pose === "shocked" ? 0 : blink}
            wideEyes={pose === "shocked"}
            accent={accent}
          />
        </g>

        {pose === "shocked" ? (
          <g opacity={0.85}>
            {[-1, 1].map((dir) => (
              <path
                key={dir}
                d={`M${200 + dir * 92} 96 l${dir * 20} -22`}
                stroke={theme.accent.coral}
                strokeWidth={6}
                strokeLinecap="round"
              />
            ))}
          </g>
        ) : null}
      </g>
    </g>
  );
};

/* ================================================================== *
 * Dağıtıcı
 * ================================================================== */

/**
 * Minimalist geometrik 2D karakter. Gözler kırpar, baş nefes alır, ağız ve
 * yanak ışığı canlı ses enerjisine tepki verir.
 *
 * `pose` varsayılanı "bust"tur; eski sahneler değişmeden çalışır.
 */
export const VectorCharacter: React.FC<Props> = ({
  character,
  speaking,
  seed = 0,
  size = 520,
  pose,
  opacity = 1,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const activePose: CharacterPose = pose ?? character.pose ?? "bust";
  const energy = voiceEnergy(frame, speaking, seed);
  const blink = blinkAmount(frame, seed);
  const accent = character.accent ?? theme.accent.violet;

  const breathe = Math.sin((frame / fps) * Math.PI * 0.9) * 4;
  const sway = Math.sin((frame / fps) * Math.PI * 0.55 + seed) * 1.6;

  const entry = spring({
    frame,
    fps,
    config: { damping: 200, stiffness: 140, mass: 0.9 },
  });

  // silikleşme: saydamlık + kenarlarda hafif dağılma
  const fade = Math.max(0, Math.min(1, opacity));
  const smear = (1 - fade) * 7;

  if (activePose === "bust") {
    return (
      <BustCharacter
        character={character}
        energy={energy}
        blink={blink}
        accent={accent}
        entry={entry}
        breathe={breathe}
        sway={sway}
        size={size}
        seed={seed}
      />
    );
  }

  const height = size * character.scale;
  const width = height * (BODY_W / BODY_H);

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${BODY_W} ${BODY_H}`}
      style={{
        transform: `translateX(${character.offsetX}px) translateY(${
          (1 - entry) * 20
        }px)`,
        opacity: entry * fade,
        filter: smear > 0.01 ? `blur(${smear.toFixed(2)}px)` : undefined,
        overflow: "visible",
      }}
    >
      <defs>
        <radialGradient id={`body-glow-${seed}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={hexAlpha(accent, 0.4)} />
          <stop offset="100%" stopColor={hexAlpha(accent, 0)} />
        </radialGradient>
      </defs>

      {/* konuşurken etrafa vuran yumuşak hale */}
      <ellipse
        cx={200}
        cy={300}
        rx={200 + energy * 24}
        ry={270}
        fill={`url(#body-glow-${seed})`}
        opacity={0.2 + energy * 0.4}
      />

      <FullBody
        character={character}
        energy={energy}
        blink={blink}
        accent={accent}
        frame={frame}
        fps={fps}
        pose={activePose}
      />

      {/* zemin gölgesi yalnızca ayaktaki pozlarda: oturan figür zaten
          mobilyanın üstünde durur, yere gölge düşürmez */}
      {activePose === "standing" ||
      activePose === "walking" ||
      activePose === "holding_phone" ||
      activePose === "shocked" ? (
        <ellipse cx={204} cy={GROUND + 4} rx={92} ry={14} fill="rgba(0,0,0,0.45)" />
      ) : null}
    </svg>
  );
};

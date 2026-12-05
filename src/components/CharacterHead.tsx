import React from "react";
import type { CharacterDef } from "../types/episode";

type Props = {
  character: CharacterDef;
  /** 0–1 konuşma enerjisi: ağzı açar, yanak ışığını parlatır. */
  energy: number;
  /** 0–1 göz kırpma miktarı; 1 tamamen kapalı. */
  blink: number;
  /** Gözleri büyütür (şaşkınlık). */
  wideEyes?: boolean;
  accent: string;
};

/**
 * Karakterin başı, kendi yerel koordinatlarında (merkez 0,0) çizilir.
 * Hem büst (webcam) hem de tam boy pozlar bu bileşeni kullanır, böylece
 * yüz dili her yerde aynıdır.
 */
export const CharacterHead: React.FC<Props> = ({
  character,
  energy,
  blink,
  wideEyes = false,
  accent,
}) => {
  const mouthOpen = 6 + energy * 26;
  const mouthWidth = 44 + energy * 14;

  const browLift =
    character.mood === "tense"
      ? -6
      : character.mood === "happy"
        ? -3
        : character.mood === "tired"
          ? 4
          : 0;

  const eyeRx = wideEyes ? 11.5 : 9;
  const eyeRy = wideEyes ? 14 : 11;

  return (
    <>
      {/* yüz */}
      <rect x={-64} y={-70} width={128} height={140} rx={54} fill={character.skin} />

      {/* saç */}
      <path
        d="M-64 -10 C-64 -58 -34 -78 0 -78 C34 -78 64 -58 64 -10 C64 -30 46 -42 0 -42 C-46 -42 -64 -30 -64 -10 Z"
        fill={character.hair}
      />

      {/* sese tepki veren yanak ışığı */}
      <circle cx={-44} cy={20} r={12} fill={accent} opacity={0.15 + energy * 0.45} />
      <circle cx={44} cy={20} r={12} fill={accent} opacity={0.15 + energy * 0.45} />

      {/* kaşlar */}
      <rect x={-40} y={-16 + browLift} width={30} height={6} rx={3} fill={character.hair} />
      <rect x={10} y={-16 + browLift} width={30} height={6} rx={3} fill={character.hair} />

      {/* gözler — kırparken scaleY ile kapanır */}
      <g transform={`translate(-25 8) scale(1 ${1 - blink * 0.92})`}>
        <ellipse cx={0} cy={0} rx={eyeRx} ry={eyeRy} fill="#0F1115" />
        <circle cx={3} cy={-4} r={3} fill="rgba(255,255,255,0.75)" />
      </g>
      <g transform={`translate(25 8) scale(1 ${1 - blink * 0.92})`}>
        <ellipse cx={0} cy={0} rx={eyeRx} ry={eyeRy} fill="#0F1115" />
        <circle cx={3} cy={-4} r={3} fill="rgba(255,255,255,0.75)" />
      </g>

      {character.glasses ? (
        <g stroke={accent} strokeWidth={4} fill="rgba(139,92,246,0.08)" opacity={0.85}>
          <rect x={-44} y={-6} width={38} height={30} rx={10} />
          <rect x={6} y={-6} width={38} height={30} rx={10} />
          <path d="M-6 9 L6 9" />
        </g>
      ) : null}

      {/* burun */}
      <path
        d="M0 16 L0 34 L10 34"
        fill="none"
        stroke="rgba(0,0,0,0.22)"
        strokeWidth={4}
        strokeLinecap="round"
      />

      {/* ağız — ses enerjisiyle açılır */}
      <rect
        x={-mouthWidth / 2}
        y={48 - mouthOpen / 2}
        width={mouthWidth}
        height={mouthOpen}
        rx={Math.min(mouthOpen / 2, 14)}
        fill="#1A1016"
      />
      {character.mood === "happy" ? (
        <path
          d={`M${-mouthWidth / 2} 48 Q0 ${62 + energy * 6} ${mouthWidth / 2} 48`}
          fill="none"
          stroke="#1A1016"
          strokeWidth={5}
          strokeLinecap="round"
        />
      ) : null}
    </>
  );
};

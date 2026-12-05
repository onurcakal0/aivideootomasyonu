import type { Line } from "../types/episode";
import { requireLineTiming } from "../types/episode";

export type ActiveLine = {
  line: Line;
  index: number;
  /** Frames since this line started. */
  localFrame: number;
  /** 0 -> 1 progress through the spoken part of the line. */
  progress: number;
  /** True while the audio (not the trailing pad) is playing. */
  speaking: boolean;
};

/**
 * Which line owns the given scene-local frame.
 * Returns null before the first line and inside the trailing breath.
 */
export const activeLineAt = (
  lines: Line[],
  sceneFrame: number,
): ActiveLine | null => {
  for (let index = 0; index < lines.length; index++) {
    const line = lines[index];
    if (!line) continue;
    const { startFrame, durationInFrames, speechInFrames } =
      requireLineTiming(line);
    const end = startFrame + durationInFrames;
    if (sceneFrame >= startFrame && sceneFrame < end) {
      const localFrame = sceneFrame - startFrame;
      return {
        line,
        index,
        localFrame,
        progress:
          speechInFrames > 0
            ? Math.min(1, localFrame / speechInFrames)
            : 1,
        speaking: localFrame < speechInFrames,
      };
    }
  }
  return null;
};

/** Lines that have already started by `sceneFrame`, in order. */
export const revealedLines = (lines: Line[], sceneFrame: number): Line[] =>
  lines.filter((line) => {
    const { startFrame } = requireLineTiming(line);
    return sceneFrame >= startFrame;
  });

/** Index of the last line that has started; -1 when none has. */
export const revealedCount = (lines: Line[], sceneFrame: number): number =>
  revealedLines(lines, sceneFrame).length;

/**
 * Deterministic 0..1 noise. Same frame always yields the same value, so
 * renders are reproducible and chunked rendering never flickers.
 */
export const noise = (seed: number): number => {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};

/**
 * Procedural voice energy in 0..1 — drives mouth shapes and waveforms.
 * `speaking === false` decays smoothly to silence instead of cutting out.
 */
export const voiceEnergy = (
  frame: number,
  speaking: boolean,
  seed = 0,
): number => {
  if (!speaking) return 0;
  const slow = noise(Math.floor(frame / 3) + seed * 17);
  const fast = noise(frame + seed * 31);
  const syllable = 0.5 + 0.5 * Math.sin((frame / 30) * Math.PI * 5.5 + seed);
  return Math.min(1, 0.25 + 0.45 * slow + 0.2 * fast * syllable);
};

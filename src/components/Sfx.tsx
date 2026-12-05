import React from "react";
import { Audio, Sequence, staticFile } from "remotion";

type Props = {
  /** Filename inside `public/sfx/`. Nothing renders when undefined. */
  file?: string;
  /** Episode-absolute (or sequence-relative) frame to fire on. */
  at: number;
  volume?: number;
};

/**
 * One-shot sound effect. `scripts/build-audio.ts` creates a silent
 * placeholder for any referenced file that does not exist yet, so a
 * missing asset never breaks a render.
 */
export const Sfx: React.FC<Props> = ({ file, at, volume = 0.6 }) => {
  if (!file) return null;
  return (
    <Sequence from={at} durationInFrames={60} layout="none">
      <Audio src={staticFile(`sfx/${file}`)} volume={volume} />
    </Sequence>
  );
};

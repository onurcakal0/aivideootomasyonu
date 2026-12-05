import React from "react";
import { Audio, Sequence, staticFile } from "remotion";
import type { Line } from "../types/episode";
import { requireLineTiming } from "../types/episode";
import { Sfx } from "./Sfx";

type Props = {
  lines: Line[];
  volume?: number;
};

/**
 * Mounts one <Audio> per spoken line at its scene-relative start frame,
 * plus any per-line sound effects. Silent lines contribute timing only.
 */
export const LineAudio: React.FC<Props> = ({ lines, volume = 1 }) => (
  <>
    {lines.map((line) => {
      const { startFrame, durationInFrames } = requireLineTiming(line);
      return (
        <React.Fragment key={`audio-${line.id}`}>
          {line.audioSrc ? (
            <Sequence
              from={startFrame}
              durationInFrames={durationInFrames}
              layout="none"
            >
              <Audio src={staticFile(line.audioSrc)} volume={volume} />
            </Sequence>
          ) : null}
          <Sfx file={line.sfx} at={startFrame} />
        </React.Fragment>
      );
    })}
  </>
);

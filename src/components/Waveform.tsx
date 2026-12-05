import React from "react";
import { useCurrentFrame, interpolate } from "remotion";
import { noise, voiceEnergy } from "./timeline";
import { hexAlpha } from "../theme";

type Props = {
  active: boolean;
  color: string;
  bars?: number;
  width?: number;
  height?: number;
  /** Changes the noise pattern so two waveforms never move in lockstep. */
  seed?: number;
  rounded?: boolean;
};

/**
 * Live audio waveform. Deterministic per frame, so chunked renders match.
 * Decays to a thin idle line when `active` is false.
 */
export const Waveform: React.FC<Props> = ({
  active,
  color,
  bars = 28,
  width = 420,
  height = 96,
  seed = 0,
  rounded = true,
}) => {
  const frame = useCurrentFrame();
  const energy = voiceEnergy(frame, active, seed);
  const idle = interpolate(energy, [0, 0.2], [1, 0], {
    extrapolateRight: "clamp",
  });

  const barWidth = width / (bars * 1.8);
  const gap = (width - bars * barWidth) / (bars - 1);

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap,
        width,
        height,
      }}
    >
      {new Array(bars).fill(0).map((_, i) => {
        // centre bars are taller than the edges
        const centerFalloff =
          1 - Math.abs(i - (bars - 1) / 2) / ((bars - 1) / 2);
        const jitter = noise(i * 7.13 + Math.floor(frame / 2) + seed * 53);
        const amplitude =
          energy * (0.35 + 0.65 * centerFalloff) * (0.45 + 0.9 * jitter);
        const barHeight = Math.max(
          4,
          amplitude * height + idle * 4,
        );
        return (
          <div
            key={i}
            style={{
              width: barWidth,
              height: barHeight,
              borderRadius: rounded ? barWidth : 1,
              background: color,
              opacity: 0.55 + 0.45 * amplitude,
              boxShadow: amplitude > 0.5 ? `0 0 14px ${hexAlpha(color, 0.5)}` : undefined,
            }}
          />
        );
      })}
    </div>
  );
};

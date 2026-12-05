import type { Line } from "../types/episode";
import { requireLineTiming } from "../types/episode";

/** `afterLine` verildiyse o repliğin, yoksa `fallback` sıradaki repliğin başlangıcı. */
export const revealFrame = (
  lines: Line[],
  afterLine: string | undefined,
  fallbackIndex: number,
  fallbackFrame: number,
): number => {
  const line = afterLine ? lines.find((l) => l.id === afterLine) : lines[fallbackIndex];
  return line ? requireLineTiming(line).startFrame : fallbackFrame;
};

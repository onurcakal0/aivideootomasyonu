import { useCurrentFrame } from "remotion";
import { useThemePreset } from "../themes/ThemeContext";
import { worldPalette } from "../themes/themePresets";
import type { TimeOfDay } from "./lighting";

/** Tema duyarlı mekânların ortak girdisi: frame, tema ve saate göre boyalar. */
export const useWorld = (time: TimeOfDay) => {
  const frame = useCurrentFrame();
  const preset = useThemePreset();
  return { frame, preset, c: worldPalette(preset, time), night: time === "night" };
};

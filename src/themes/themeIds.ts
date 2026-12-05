export const THEME_IDS = [
  "noir_dark",
  "warm_editorial",
  "daylight_clean",
  "retro_analog",
  "clinical_white",
] as const;
export type ThemeId = (typeof THEME_IDS)[number];

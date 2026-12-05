import { theme as noirUi, hexAlpha } from "../theme";
import type { Tone } from "../types/episode";

import type { ThemeId } from "./themeIds";

export { THEME_IDS, type ThemeId } from "./themeIds";

export type TextureKind = "none" | "paper" | "film_vhs" | "soft_light" | "tile";

/** UI jetonları — `theme.ts` içindeki sabitle aynı şekil. */
export type UiTokens = {
  bg: { base: string; deep: string; raise: string };
  text: { primary: string; secondary: string; muted: string };
  accent: { coral: string; orange: string; violet: string; green: string };
  glass: { fill: string; border: string; borderColor: string; highlight: string };
  radius: { sm: number; md: number; lg: number; pill: number };
  font: { sans: string; mono: string };
  shadow: { card: string; lift: string };
};

/** Mekân çizimlerinin kullandığı boya kutusu. */
export type WorldPalette = {
  skyTop: string;
  skyBottom: string;
  wall: string;
  wallAlt: string;
  floor: string;
  floorAlt: string;
  furniture: string;
  furnitureAlt: string;
  metal: string;
  foliage: string;
  foliageAlt: string;
  glass: string;
  light: string;
  /** Vurgular: sırayla sıcak, soğuk, tehlike. */
  warm: string;
  cool: string;
  alert: string;
  paper: string;
  /** Kontur / çizgi rengi. */
  line: string;
};

export type ThemePreset = {
  id: ThemeId;
  label: string;
  dark: boolean;
  ui: UiTokens;
  world: WorldPalette;
  /** Başlık yazı tipi: temanın karakterini en çok bu taşır. */
  displayFont: string;
  /** Çizgi/metin için "mürekkep" rengi; saydam katmanlar bundan türetilir. */
  ink: string;
  texture: TextureKind;
  /** Mevcut (karanlık çizilmiş) mekânları temaya çeken CSS filtresi. */
  sceneFilter: string;
  /** Sahnenin üstüne binen ışık tonu. */
  grade: { color: string; opacity: number; blend: "normal" | "multiply" | "overlay" | "soft-light" | "screen" };
  vignette: string;
  /** Dikey formatta mekânın üst/alt bandı. */
  band: string;
  characterOutline: string;
};

const SERIF = '"Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif';
const ROUNDED = '"Avenir Next", "Inter", "SF Pro Display", system-ui, sans-serif';
const TYPEWRITER = '"American Typewriter", "Courier Prime", "Courier New", monospace';
const GROTESK = '"Helvetica Neue", "Inter", Arial, sans-serif';

type LightUiInput = {
  base: string;
  deep: string;
  raise: string;
  ink: string;
  accent: UiTokens["accent"];
  card: string;
  sans: string;
  radius: UiTokens["radius"];
  shadow: string;
};

const buildUi = (i: LightUiInput): UiTokens => ({
  bg: { base: i.base, deep: i.deep, raise: i.raise },
  text: { primary: i.ink, secondary: hexAlpha(i.ink, 0.74), muted: hexAlpha(i.ink, 0.46) },
  accent: i.accent,
  glass: {
    fill: i.card,
    border: `1.5px solid ${hexAlpha(i.ink, 0.14)}`,
    borderColor: hexAlpha(i.ink, 0.14),
    highlight: hexAlpha(i.ink, 0.03),
  },
  radius: i.radius,
  font: { sans: i.sans, mono: noirUi.font.mono },
  shadow: { card: i.shadow, lift: i.shadow },
});

export const THEMES: Record<ThemeId, ThemePreset> = {
  noir_dark: {
    id: "noir_dark",
    label: "Noir",
    dark: true,
    ui: noirUi,
    world: {
      skyTop: "#07080D", skyBottom: "#1B2232", wall: "#1D2330", wallAlt: "#252C3B",
      floor: "#141821", floorAlt: "#1B202B", furniture: "#2B313E", furnitureAlt: "#39425A",
      metal: "#555F75", foliage: "#1F3B34", foliageAlt: "#2D5247", glass: "#2A3A52",
      light: "#FDE68A", warm: "#F97316", cool: "#8B5CF6", alert: "#FF5A5F",
      paper: "#E9E4D8", line: "#07080D",
    },
    displayFont: noirUi.font.sans,
    ink: "#FFFFFF",
    texture: "none",
    sceneFilter: "none",
    grade: { color: "#8B5CF6", opacity: 0, blend: "normal" },
    vignette: "radial-gradient(1500px 950px at 50% 48%, rgba(0,0,0,0) 42%, rgba(0,0,0,0.62) 100%)",
    band: "#0B0D12",
    characterOutline: "#07080D",
  },

  warm_editorial: {
    id: "warm_editorial",
    label: "Sıcak Editoryal",
    dark: false,
    ui: buildUi({
      base: "#F4EFE6", deep: "#E8DFCF", raise: "#FBF8F2", ink: "#221C17",
      accent: { coral: "#C4593B", orange: "#C98F1E", violet: "#7A4E6B", green: "#5C7A4A" },
      card: "rgba(251,248,242,0.94)", sans: SERIF,
      radius: { sm: 4, md: 8, lg: 12, pill: 999 },
      shadow: "0 18px 40px -24px rgba(74,52,32,0.45)",
    }),
    world: {
      skyTop: "#E9D9BD", skyBottom: "#F6E9D2", wall: "#EADFCB", wallAlt: "#DDCDB0",
      floor: "#B99B78", floorAlt: "#A98A66", furniture: "#8A5A3B", furnitureAlt: "#C4593B",
      metal: "#9C9285", foliage: "#6F8456", foliageAlt: "#8DA06C", glass: "#CFE0DC",
      light: "#F3C969", warm: "#C4593B", cool: "#4F6D7A", alert: "#B23A2A",
      paper: "#FBF8F2", line: "#221C17",
    },
    displayFont: SERIF,
    ink: "#221C17",
    texture: "paper",
    sceneFilter: "sepia(0.42) saturate(1.05) brightness(1.55) contrast(0.86)",
    grade: { color: "#E8C58C", opacity: 0.3, blend: "multiply" },
    vignette: "radial-gradient(1500px 1100px at 50% 48%, rgba(0,0,0,0) 55%, rgba(110,78,44,0.22) 100%)",
    band: "#F4EFE6",
    characterOutline: "#221C17",
  },

  daylight_clean: {
    id: "daylight_clean",
    label: "Gün Işığı",
    dark: false,
    ui: buildUi({
      base: "#EAF3FB", deep: "#D6E7F5", raise: "#FFFFFF", ink: "#16283D",
      accent: { coral: "#F2706B", orange: "#F2A53A", violet: "#5B7CE0", green: "#2FA77A" },
      card: "rgba(255,255,255,0.93)", sans: ROUNDED,
      radius: { sm: 14, md: 24, lg: 36, pill: 999 },
      shadow: "0 24px 50px -26px rgba(40,86,130,0.42)",
    }),
    world: {
      skyTop: "#8CC7F2", skyBottom: "#E4F3FD", wall: "#F1EEF6", wallAlt: "#DCE6F2",
      floor: "#C9D3DF", floorAlt: "#B8C5D4", furniture: "#8FA6C2", furnitureAlt: "#F2B8A8",
      metal: "#AEBBCB", foliage: "#63B58A", foliageAlt: "#8FD0A8", glass: "#BFE2F8",
      light: "#FFF3C4", warm: "#F2A53A", cool: "#5B7CE0", alert: "#F2706B",
      paper: "#FFFFFF", line: "#2B405C",
    },
    displayFont: ROUNDED,
    ink: "#16283D",
    texture: "soft_light",
    sceneFilter: "sepia(0.2) saturate(1.55) brightness(1.9) contrast(0.84)",
    grade: { color: "#FFD89A", opacity: 0.28, blend: "soft-light" },
    vignette: "radial-gradient(1500px 1100px at 50% 40%, rgba(255,255,255,0) 55%, rgba(80,130,180,0.18) 100%)",
    band: "#EAF3FB",
    characterOutline: "#2B405C",
  },

  retro_analog: {
    id: "retro_analog",
    label: "90'lar Analog",
    dark: true,
    ui: buildUi({
      base: "#1D3330", deep: "#142624", raise: "#27433F", ink: "#F3E3C2",
      accent: { coral: "#E8774A", orange: "#E9A23B", violet: "#7FB5A8", green: "#A7B86A" },
      card: "rgba(30,54,50,0.93)", sans: TYPEWRITER,
      radius: { sm: 3, md: 6, lg: 10, pill: 999 },
      shadow: "0 20px 44px -22px rgba(0,0,0,0.65)",
    }),
    world: {
      skyTop: "#3E5F5A", skyBottom: "#D99A55", wall: "#4A6660", wallAlt: "#5C7A70",
      floor: "#3A2E26", floorAlt: "#4B3C30", furniture: "#7A5232", furnitureAlt: "#B36F3B",
      metal: "#8E8F7C", foliage: "#5F7442", foliageAlt: "#7D9254", glass: "#8FB3A8",
      light: "#F6C66B", warm: "#E9A23B", cool: "#7FB5A8", alert: "#D4573B",
      paper: "#EBDDBB", line: "#14211F",
    },
    displayFont: TYPEWRITER,
    ink: "#F3E3C2",
    texture: "film_vhs",
    sceneFilter: "sepia(0.55) hue-rotate(-8deg) saturate(1.15) brightness(1.2) contrast(0.94)",
    grade: { color: "#2F6A62", opacity: 0.2, blend: "soft-light" },
    vignette: "radial-gradient(1300px 900px at 50% 50%, rgba(0,0,0,0) 40%, rgba(20,12,4,0.6) 100%)",
    band: "#142624",
    characterOutline: "#14211F",
  },

  clinical_white: {
    id: "clinical_white",
    label: "Klinik Beyaz",
    dark: false,
    ui: buildUi({
      base: "#F2F4F6", deep: "#E2E6EA", raise: "#FFFFFF", ink: "#10151B",
      accent: { coral: "#D7141F", orange: "#D7141F", violet: "#0F47AF", green: "#0F47AF" },
      card: "rgba(255,255,255,0.97)", sans: GROTESK,
      radius: { sm: 2, md: 4, lg: 6, pill: 999 },
      shadow: "0 10px 28px -18px rgba(16,21,27,0.38)",
    }),
    world: {
      skyTop: "#D5DCE3", skyBottom: "#F2F4F6", wall: "#EEF1F4", wallAlt: "#DDE3E9",
      floor: "#C5CCD3", floorAlt: "#B6BEC7", furniture: "#9BA6B2", furnitureAlt: "#CFD6DD",
      metal: "#AAB3BD", foliage: "#7C9C8C", foliageAlt: "#9AB8A8", glass: "#CFDCEC",
      light: "#FFFFFF", warm: "#D7141F", cool: "#0F47AF", alert: "#D7141F",
      paper: "#FFFFFF", line: "#1B2430",
    },
    displayFont: GROTESK,
    ink: "#10151B",
    texture: "tile",
    sceneFilter: "grayscale(0.82) brightness(2.05) contrast(0.8)",
    grade: { color: "#DCE8F5", opacity: 0.18, blend: "soft-light" },
    vignette: "radial-gradient(1500px 1100px at 50% 50%, rgba(0,0,0,0) 62%, rgba(40,52,66,0.14) 100%)",
    band: "#F2F4F6",
    characterOutline: "#1B2430",
  },
};

export const getTheme = (id: ThemeId | undefined): ThemePreset =>
  THEMES[id ?? "noir_dark"];

export const uiToneColor = (ui: UiTokens, tone: Tone): string => {
  switch (tone) {
    case "accent":
      return ui.accent.coral;
    case "warning":
      return ui.accent.orange;
    case "ai":
      return ui.accent.violet;
    case "positive":
      return ui.accent.green;
    case "neutral":
    default:
      return ui.text.primary;
  }
};

/** İki hex rengi karıştırır; t = 0 → a, t = 1 → b. */
export const mix = (a: string, b: string, t: number): string => {
  const parse = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const x = parse(a);
  const y = parse(b);
  const channel = (i: number) =>
    Math.round((x[i] ?? 0) + ((y[i] ?? 0) - (x[i] ?? 0)) * t)
      .toString(16)
      .padStart(2, "0");
  return `#${channel(0)}${channel(1)}${channel(2)}`;
};

type Time = "morning" | "day" | "sunset" | "night";

/**
 * Temanın boyalarını günün saatine göre kaydırır. Yeni mekânlar yalnızca
 * buradan renk alır; böylece her tema + saat birleşimi kendiliğinden çalışır.
 */
export const worldPalette = (preset: ThemePreset, time: Time): WorldPalette => {
  const base = preset.world;
  const shift: Record<Time, { tint: string; amount: number; sky: [string, string] }> = {
    morning: { tint: "#FFE3B0", amount: 0.08, sky: [mix(base.skyTop, "#9FBBD6", 0.3), mix(base.skyBottom, "#FFD9A8", 0.45)] },
    day: { tint: "#FFFFFF", amount: preset.dark ? 0.14 : 0, sky: preset.dark ? [mix(base.skyTop, "#5E8CB8", 0.7), mix(base.skyBottom, "#A9C6DC", 0.7)] : [base.skyTop, base.skyBottom] },
    sunset: { tint: "#E8703A", amount: 0.16, sky: [mix(base.skyTop, "#4A2F55", 0.65), mix(base.skyBottom, "#F28A3C", 0.75)] },
    night: { tint: "#0A0E1C", amount: preset.dark ? 0.12 : 0.55, sky: [mix(base.skyTop, "#05070F", 0.85), mix(base.skyBottom, "#1D2744", 0.85)] },
  };
  const s = shift[time];
  const t = (c: string) => mix(c, s.tint, s.amount);
  return {
    ...base,
    skyTop: s.sky[0],
    skyBottom: s.sky[1],
    wall: t(base.wall),
    wallAlt: t(base.wallAlt),
    floor: t(base.floor),
    floorAlt: t(base.floorAlt),
    furniture: t(base.furniture),
    furnitureAlt: t(base.furnitureAlt),
    metal: t(base.metal),
    foliage: t(base.foliage),
    foliageAlt: t(base.foliageAlt),
    glass: t(base.glass),
  };
};

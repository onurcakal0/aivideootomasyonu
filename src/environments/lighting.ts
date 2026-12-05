import { world, hexAlpha } from "../theme";

export type TimeOfDay = "morning" | "day" | "sunset" | "night";
export type Atmosphere =
  | "none"
  | "rain"
  | "snow"
  | "dust_motes"
  | "city_fog"
  | "screen_glow"
  | "neon_glow";
export type CameraMove =
  | "static"
  | "slow_zoom_in"
  | "slow_zoom_out"
  | "pan_left"
  | "pan_right"
  | "dramatic_push";

/**
 * Tek bir `timeOfDay` prop'u bütün mekânın ışığını sürer: gökyüzü gradyanı,
 * pencereden giren huzmenin rengi, iç mekân lambalarının açık/kapalı olması
 * ve sahnenin üstüne binen renk filtresi.
 */
export type Lighting = {
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  /** Pencereden sızan ana ışığın rengi. */
  keyLight: string;
  /** Pencere huzmesinin yoğunluğu, 0–1. */
  keyStrength: number;
  /** Ortam dolgu ışığı — gölgelerin ne kadar açılacağı. */
  fill: string;
  /** İç mekân lambaları bu saatte yanıyor mu? */
  lampsOn: boolean;
  /** Binaların pencerelerinin kaçı yanıyor, 0–1. */
  windowLitRatio: number;
  /** Sahnenin tamamına binen renk filtresi. */
  grade: string;
  gradeOpacity: number;
  /** Zemine düşen gölgelerin koyuluğu, 0–1. */
  shadowStrength: number;
  stars: boolean;
  /** İç mekân duvarı — saate göre açılır/koyulaşır. */
  wall: string;
  /** İç mekân zemini. */
  floor: string;
};

const LIGHTING: Record<TimeOfDay, Lighting> = {
  morning: {
    skyTop: "#1E2A3D",
    skyMid: "#4A5B78",
    skyBottom: "#C98C5E",
    keyLight: world.warm.sun,
    keyStrength: 0.75,
    fill: hexAlpha(world.warm.sun, 0.1),
    lampsOn: false,
    windowLitRatio: 0.12,
    grade: "#FDE68A",
    gradeOpacity: 0.07,
    shadowStrength: 0.55,
    stars: false,
    wall: "#3C4559",
    floor: "#272D3A",
  },
  day: {
    skyTop: "#2B4A6F",
    skyMid: "#5E8CB8",
    skyBottom: "#A9C6DC",
    keyLight: "#FFFFFF",
    keyStrength: 0.9,
    fill: "rgba(255,255,255,0.12)",
    lampsOn: false,
    windowLitRatio: 0.05,
    grade: "#9CC3E0",
    gradeOpacity: 0.05,
    shadowStrength: 0.45,
    stars: false,
    wall: "#47526A",
    floor: "#2E3543",
  },
  sunset: {
    skyTop: "#2A1E3D",
    skyMid: "#8B4A5C",
    skyBottom: "#F97316",
    keyLight: world.warm.lamp,
    keyStrength: 0.85,
    fill: hexAlpha(world.warm.lamp, 0.14),
    lampsOn: true,
    windowLitRatio: 0.38,
    grade: "#F97316",
    gradeOpacity: 0.12,
    shadowStrength: 0.68,
    stars: false,
    wall: "#322730",
    floor: "#211B22",
  },
  night: {
    skyTop: "#07080D",
    skyMid: "#0E1015",
    skyBottom: "#1B2232",
    keyLight: world.cool.moon,
    keyStrength: 0.32,
    fill: hexAlpha(world.cool.neon, 0.1),
    lampsOn: true,
    windowLitRatio: 0.3,
    grade: "#8B5CF6",
    gradeOpacity: 0.14,
    shadowStrength: 0.85,
    stars: true,
    wall: "#191E28",
    floor: "#14181F",
  },
};

export const getLighting = (timeOfDay: TimeOfDay): Lighting =>
  LIGHTING[timeOfDay];

/** Mekânların ortak 1920×1080 çizim alanı. */
export const STAGE_WIDTH = 1920;
export const STAGE_HEIGHT = 1080;

/** Karakterin bir mekânda duracağı perspektif noktası. */
export type CharacterAnchor = {
  /** Karakterin ayaklarının bastığı nokta, 1920×1080 sahne koordinatında. */
  x: number;
  y: number;
  /** Karakter SVG'sinin ölçeği — uzaktaki mekânlarda küçülür. */
  scale: number;
};

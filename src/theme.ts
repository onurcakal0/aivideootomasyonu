import type { Tone } from "./types/episode";

/**
 * Single source of truth for the dark-mode visual identity.
 * Everything else in src/ reads colours and easing from here.
 */
export const theme = {
  bg: {
    base: "#121212",
    deep: "#0C0C0E",
    raise: "#18181B",
  },
  text: {
    primary: "#F3F4F6",
    secondary: "rgba(243,244,246,0.68)",
    muted: "rgba(243,244,246,0.38)",
  },
  accent: {
    coral: "#FF5A5F",
    orange: "#F97316",
    violet: "#8B5CF6",
    green: "#22C55E",
  },
  glass: {
    fill: "rgba(24,24,27,0.85)",
    border: "1px solid rgba(255,255,255,0.08)",
    borderColor: "rgba(255,255,255,0.08)",
    highlight: "rgba(255,255,255,0.04)",
  },
  radius: {
    sm: 10,
    md: 18,
    lg: 28,
    pill: 999,
  },
  font: {
    sans: '"Inter", "SF Pro Display", "Helvetica Neue", system-ui, sans-serif',
    mono: '"JetBrains Mono", "SF Mono", ui-monospace, monospace',
  },
  shadow: {
    card: "0 24px 60px -24px rgba(0,0,0,0.75)",
    lift: "0 32px 80px -30px rgba(0,0,0,0.85)",
  },
} as const;

export const toneColor = (tone: Tone): string => {
  switch (tone) {
    case "accent":
      return theme.accent.coral;
    case "warning":
      return theme.accent.orange;
    case "ai":
      return theme.accent.violet;
    case "positive":
      return theme.accent.green;
    case "neutral":
    default:
      return theme.text.primary;
  }
};

/** Translucent version of a tone, for fills and glows. */
export const toneAlpha = (tone: Tone, alpha: number): string => {
  const hex = toneColor(tone);
  return hexAlpha(hex, alpha);
};

export const hexAlpha = (hex: string, alpha: number): string => {
  const clean = hex.replace("#", "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

/**
 * Sinematik mekân paleti. Sahne bileşenleri gölgeleri, iç mekân lambalarını
 * ve şehir neonlarını buradan okur; UI paletiyle (theme.accent) uyumludur.
 */
export const world = {
  shadow: {
    deep: "#0E1015",
    mid: "#181B24",
    soft: "#232733",
  },
  warm: {
    lamp: "#F97316",
    bulb: "#FBBF24",
    sun: "#FDE68A",
  },
  cool: {
    neon: "#8B5CF6",
    screen: "#38BDF8",
    moon: "#A5B4FC",
  },
  drama: "#FF5A5F",
} as const;

/** Snappy spring presets — no slow PowerPoint easing anywhere. */
export const springs = {
  snap: { damping: 200, stiffness: 220, mass: 0.6 },
  pop: { damping: 14, stiffness: 320, mass: 0.7 },
  settle: { damping: 200, stiffness: 120, mass: 0.9 },
  drop: { damping: 18, stiffness: 240, mass: 0.8 },
} as const;

export const glassCard = {
  background: theme.glass.fill,
  border: theme.glass.border,
  borderRadius: theme.radius.lg,
  boxShadow: theme.shadow.card,
  backdropFilter: "blur(18px)",
} as const;

import React, { createContext, useContext } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { hexAlpha } from "../theme";
import { noise } from "../components/timeline";
import { getTheme, type ThemeId, type ThemePreset, type UiTokens } from "./themePresets";

const ThemeContext = createContext<ThemePreset>(getTheme(undefined));

export const ThemeProvider: React.FC<{ id?: ThemeId; children: React.ReactNode }> = ({
  id,
  children,
}) => <ThemeContext.Provider value={getTheme(id)}>{children}</ThemeContext.Provider>;

export const useThemePreset = (): ThemePreset => useContext(ThemeContext);
export const useUi = (): UiTokens => useContext(ThemeContext).ui;

/** Kâğıt/film greni: tek bir SVG karosu, her frame'de yeniden hesaplanmaz. */
const grainTile = (frequency: number): string =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='320' height='320'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='${frequency}' numOctaves='3' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>`,
  )}")`;

const PAPER = grainTile(0.82);
const FILM = grainTile(0.95);

/** Temanın dokusu: sahnenin üstüne, altyazının altına serilir. */
export const ThemeTexture: React.FC = () => {
  const preset = useThemePreset();
  const frame = useCurrentFrame();
  const base: React.CSSProperties = { pointerEvents: "none" };

  switch (preset.texture) {
    case "paper":
      return (
        <AbsoluteFill style={{ ...base, backgroundImage: PAPER, opacity: 0.17, mixBlendMode: "multiply" }} />
      );
    case "film_vhs": {
      const step = Math.floor(frame / 2);
      const bandY = ((frame * 7) % 2300) - 200;
      return (
        <AbsoluteFill style={base}>
          <AbsoluteFill
            style={{
              backgroundImage: FILM,
              backgroundPosition: `${Math.floor(noise(step) * 320)}px ${Math.floor(noise(step + 7) * 320)}px`,
              opacity: 0.2,
              mixBlendMode: "overlay",
            }}
          />
          <AbsoluteFill
            style={{
              backgroundImage: "repeating-linear-gradient(0deg, rgba(0,0,0,0.16) 0px, rgba(0,0,0,0.16) 2px, rgba(0,0,0,0) 2px, rgba(0,0,0,0) 5px)",
            }}
          />
          <div style={{ position: "absolute", left: 0, right: 0, top: bandY, height: 90, background: "linear-gradient(180deg, rgba(255,240,200,0), rgba(255,240,200,0.07), rgba(255,240,200,0))" }} />
          <AbsoluteFill style={{ background: "#000", opacity: noise(step * 3) * 0.045 }} />
        </AbsoluteFill>
      );
    }
    case "soft_light":
      return (
        <AbsoluteFill
          style={{ ...base, background: "linear-gradient(135deg, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0) 38%)" }}
        />
      );
    case "tile":
      return (
        <AbsoluteFill
          style={{
            ...base,
            backgroundImage: `linear-gradient(${hexAlpha(preset.ink, 0.045)} 1px, transparent 1px), linear-gradient(90deg, ${hexAlpha(preset.ink, 0.045)} 1px, transparent 1px)`,
            backgroundSize: "90px 90px",
          }}
        />
      );
    case "none":
    default:
      return null;
  }
};

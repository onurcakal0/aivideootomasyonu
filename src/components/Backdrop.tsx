import React from "react";
import { AbsoluteFill } from "remotion";
import { hexAlpha } from "../theme";
import { useThemePreset } from "../themes/ThemeContext";

type Props = {
  /** Tint of the ambient glow behind the content. */
  glow?: string;
  /** 0 = flat black, 1 = full dot grid. */
  gridOpacity?: number;
  children?: React.ReactNode;
};

/**
 * Carbon-black stage: dot grid + fine line grid + soft vignette.
 * Every scene sits on top of this.
 */
export const Backdrop: React.FC<Props> = ({
  glow: glowProp,
  gridOpacity = 1,
  children,
}) => {
  const preset = useThemePreset();
  const theme = preset.ui;
  const glow = glowProp ?? theme.accent.violet;
  // koyu zeminde beyaz, açık zeminde mürekkep çizgiler
  const ink = (a: number) => hexAlpha(preset.ink, a);

  return (
    <AbsoluteFill style={{ backgroundColor: theme.bg.base }}>
      {/* ambient glow */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(1200px 700px at 50% 22%, ${hexAlpha(
            glow,
            0.16,
          )} 0%, rgba(0,0,0,0) 70%)`,
        }}
      />

      {/* dot grid */}
      <AbsoluteFill
        style={{
          opacity: 0.55 * gridOpacity,
          backgroundImage:
            `radial-gradient(${ink(0.09)} 1px, transparent 1px)`,
          backgroundSize: "44px 44px",
          backgroundPosition: "0 0",
        }}
      />

      {/* fine line grid */}
      <AbsoluteFill
        style={{
          opacity: 0.4 * gridOpacity,
          backgroundImage:
            `linear-gradient(${ink(0.025)} 1px, transparent 1px), linear-gradient(90deg, ${ink(0.025)} 1px, transparent 1px)`,
          backgroundSize: "176px 176px",
        }}
      />

      {children}

      {/* vignette — always on top of the content, never clipping it */}
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          background:
            preset.id === "noir_dark"
              ? "radial-gradient(1400px 900px at 50% 50%, rgba(0,0,0,0) 45%, rgba(0,0,0,0.55) 100%)"
              : preset.vignette,
        }}
      />
    </AbsoluteFill>
  );
};

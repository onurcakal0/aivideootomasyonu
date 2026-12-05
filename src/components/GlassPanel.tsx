import React from "react";
import { hexAlpha } from "../theme";
import { useThemePreset } from "../themes/ThemeContext";

type Props = {
  style?: React.CSSProperties;
  radius?: number;
  children?: React.ReactNode;
};

/** Glassmorphism card used by every UI surface in the engine. */
export const GlassPanel: React.FC<Props> = ({
  style,
  radius: radiusProp,
  children,
}) => {
  const preset = useThemePreset();
  const theme = preset.ui;
  const radius = radiusProp ?? theme.radius.lg;

  return (
  <div
    style={{
      background: theme.glass.fill,
      border: theme.glass.border,
      borderRadius: radius,
      boxShadow: theme.shadow.card,
      backdropFilter: "blur(18px)",
      position: "relative",
      overflow: "hidden",
      ...style,
    }}
  >
    {/* top specular highlight */}
    <div
      style={{
        position: "absolute",
        inset: 0,
        borderRadius: radius,
        background:
          `linear-gradient(180deg, ${hexAlpha(preset.ink, 0.055)} 0%, ${hexAlpha(preset.ink, 0)} 32%)`,
        pointerEvents: "none",
      }}
    />
    {children}
  </div>
  );
};

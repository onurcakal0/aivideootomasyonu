import React from "react";
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { SplitContrastScene as SceneType, SplitHalf, Line } from "../types/episode";
import { Backdrop } from "../components/Backdrop";
import { CastStage } from "../components/CastStage";
import { Panel } from "../components/Panel";
import { ThemeProvider, ThemeTexture, useThemePreset } from "../themes/ThemeContext";
import { revealFrame } from "./sceneUtils";

type Props = { scene: SceneType };

const Half: React.FC<{ half: SplitHalf; lines: Line[]; box: { x: number; y: number; w: number; h: number }; clock: number; enter: number; fromLeft: boolean }> = ({
  half, lines, box, clock, enter, fromLeft,
}) => {
  const parent = useThemePreset();
  return (
    <ThemeProvider id={half.theme ?? parent.id}>
      <HalfBody half={half} lines={lines} box={box} clock={clock} enter={enter} fromLeft={fromLeft} />
    </ThemeProvider>
  );
};

const HalfBody: React.FC<React.ComponentProps<typeof Half>> = ({ half, lines, box, clock, enter, fromLeft }) => {
  const preset = useThemePreset();
  return (
    <Panel
      x={box.x}
      y={box.y}
      width={box.w}
      height={box.h}
      clock={clock}
      style={{ opacity: enter, transform: `translateX(${(1 - enter) * (fromLeft ? -90 : 90)}px)` }}
      overlay={
        <>
        <div style={{ position: "absolute", left: 40, top: 26, padding: "12px 28px", borderRadius: preset.ui.radius.pill, background: preset.ui.glass.fill, border: preset.ui.glass.border, boxShadow: preset.ui.shadow.card, fontFamily: preset.displayFont, fontSize: 34, fontWeight: 800, letterSpacing: 2, color: preset.ui.text.primary }}>
          {half.label}
        </div>
        {half.badge ? (
          <div style={{ position: "absolute", right: 34, bottom: 30, padding: "14px 30px", background: preset.world.paper, border: `5px solid ${preset.world.alert}`, borderRadius: preset.ui.radius.md, color: "#17120E", fontFamily: preset.ui.font.mono, fontSize: 46, fontWeight: 900, transform: "rotate(-3deg)", boxShadow: preset.ui.shadow.card }}>
            {half.badge}
          </div>
        ) : null}
        </>
      }
    >
      <CastStage
        location={half.location}
        variant={half.locationVariant}
        timeOfDay={half.timeOfDay}
        atmosphere={half.atmosphere}
        cameraMove={half.cameraMove}
        characters={half.characters}
        crowd={half.crowd}
        focusX={half.focusX}
        lines={lines}
        characterScale={1.05}
      />
      <ThemeTexture />
    </Panel>
  );
};

/** Üst/alt (yatayda sol/sağ) ikiye bölünmüş kontrast: beklenti–gerçek, geçmiş–şimdi. */
export const SplitContrastScene: React.FC<Props> = ({ scene }) => {
  const frame = useCurrentFrame();
  const video = useVideoConfig();
  const { width, height, fps } = video;
  const preset = useThemePreset();
  const total = scene.durationInFrames ?? video.durationInFrames;
  const portrait = height > width;
  const gap = 14;
  const area = portrait ? { y: 164, h: height - 504 } : { y: 0, h: height };
  const w = portrait ? width : (width - gap) / 2;
  const h = portrait ? (area.h - gap) / 2 : area.h;
  const bottomFrom = scene.bottomAfterLine ? revealFrame(scene.lines, scene.bottomAfterLine, 1, 0) : 8;
  const config = { damping: 200, stiffness: 170, mass: 0.8 };

  return (
    <Backdrop gridOpacity={0}>
      <AbsoluteFill>
        <Half half={scene.top} lines={scene.lines} box={{ x: 0, y: area.y, w, h }} clock={total} fromLeft enter={spring({ frame, fps, config })} />
        <Half half={scene.bottom} lines={scene.lines} box={{ x: portrait ? 0 : w + gap, y: area.y + (portrait ? h + gap : 0), w, h }} clock={total} fromLeft={false} enter={spring({ frame: frame - bottomFrom, fps, config })} />
        <div style={{ position: "absolute", background: preset.world.warm, ...(portrait ? { left: 0, right: 0, top: area.y + h, height: gap } : { top: 0, bottom: 0, left: w, width: gap }) }} />
      </AbsoluteFill>
    </Backdrop>
  );
};

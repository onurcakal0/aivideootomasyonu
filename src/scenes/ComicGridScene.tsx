import React from "react";
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { ComicGridScene as SceneType } from "../types/episode";
import { Backdrop } from "../components/Backdrop";
import { CastStage } from "../components/CastStage";
import { Panel } from "../components/Panel";
import { useThemePreset } from "../themes/ThemeContext";
import { revealFrame } from "./sceneUtils";

type Props = { scene: SceneType };

/** Storyboard düzeni: 2–3 panel, konuşma ilerledikçe sırayla açılır. */
export const ComicGridScene: React.FC<Props> = ({ scene }) => {
  const frame = useCurrentFrame();
  const video = useVideoConfig();
  const { width, height, fps } = video;
  const preset = useThemePreset();
  const total = scene.durationInFrames ?? video.durationInFrames;
  const count = scene.panels.length;
  const portrait = height > width;

  const area = portrait
    ? { x: 44, y: scene.headline ? 262 : 188, w: width - 88, h: height - (scene.headline ? 622 : 548) }
    : { x: 60, y: scene.headline ? 200 : 140, w: width - 120, h: height - (scene.headline ? 440 : 380) };
  const gap = 26;

  return (
    <Backdrop gridOpacity={0.4}>
      <AbsoluteFill>
        {scene.headline ? (
          <div style={{ position: "absolute", top: 160, left: 0, right: 0, textAlign: "center", fontFamily: preset.displayFont, fontSize: 48, fontWeight: 800, color: preset.ui.text.primary }}>
            {scene.headline}
          </div>
        ) : null}
        {scene.panels.map((panel, i) => {
          // repliği olmayan paneller sahneye eşit aralıkla yayılır
          const from = revealFrame(scene.lines, panel.afterLine, i, Math.round((total / (count + 0.5)) * i));
          const local = frame - from;
          if (local < 0 && i > 0) return null;
          const pop = spring({ frame: i === 0 ? frame : local, fps, config: { damping: 15, stiffness: 210, mass: 0.7 } });
          const tilt = [-1.6, 1.4, -0.9][i] ?? 0;
          const w = portrait ? area.w : (area.w - gap * (count - 1)) / count;
          const h = portrait ? (area.h - gap * (count - 1)) / count : area.h;
          return (
            <Panel
              key={i}
              x={area.x + (portrait ? 0 : i * (w + gap))}
              y={area.y + (portrait ? i * (h + gap) : 0)}
              width={w}
              height={h}
              clock={total - Math.max(0, from)}
              style={{
                borderRadius: preset.ui.radius.md,
                border: `8px solid ${preset.world.paper}`,
                outline: `4px solid ${preset.world.line}`,
                boxShadow: preset.ui.shadow.lift,
                opacity: Math.min(1, pop * 1.4),
                transform: `rotate(${tilt + (1 - pop) * tilt * 4}deg) scale(${0.82 + pop * 0.18})`,
              }}
              overlay={
                <>
                  {panel.caption ? (
                    <div style={{ position: "absolute", top: -14, left: -10, padding: "10px 22px", background: preset.world.warm, color: "#FFF", border: `4px solid ${preset.world.line}`, fontFamily: preset.displayFont, fontSize: 28, fontWeight: 800, transform: "rotate(-2deg)" }}>
                      {panel.caption}
                    </div>
                  ) : null}
                  {panel.badge ? (
                    <div style={{ position: "absolute", left: "50%", bottom: 22, whiteSpace: "nowrap", padding: "12px 30px", background: "rgba(255,255,255,0.96)", border: "7px solid #D7141F", borderRadius: 10, color: "#D7141F", fontFamily: preset.ui.font.mono, fontSize: 40, fontWeight: 900, transform: `translateX(-50%) rotate(-5deg) scale(${1 + (1 - spring({ frame: local - 10, fps, config: { damping: 12, stiffness: 220, mass: 0.7 } })) * 1.4})`, opacity: local > 10 ? 1 : 0 }}>
                      {panel.badge}
                    </div>
                  ) : null}
                  {panel.bubble ? (
                    <div style={{ position: "absolute", top: 30, right: 18, maxWidth: "52%", padding: "18px 26px", background: "#FFFFFF", color: "#17120E", border: "4px solid #17120E", borderRadius: 34, fontFamily: preset.ui.font.sans, fontSize: 31, fontWeight: 700, lineHeight: 1.25, transform: `scale(${spring({ frame: local - 8, fps, config: { damping: 13, stiffness: 260, mass: 0.6 } })})` }}>
                      {panel.bubble}
                    </div>
                  ) : null}
                </>
              }
            >
              <CastStage
                location={panel.location}
                variant={panel.locationVariant}
                timeOfDay={panel.timeOfDay}
                atmosphere={panel.atmosphere}
                cameraMove={panel.cameraMove}
                characters={panel.characters}
                crowd={panel.crowd}
                focusX={panel.focusX}
                lines={scene.lines}
                characterScale={portrait && count === 3 ? 0.95 : 1.05}
              />
            </Panel>
          );
        })}
      </AbsoluteFill>
    </Backdrop>
  );
};

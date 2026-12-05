import React from "react";
import {
  AbsoluteFill,
  Audio,
  Sequence,
  staticFile,
  useCurrentFrame,
} from "remotion";
import type { Episode } from "./types/episode";
import { requireSceneTiming } from "./types/episode";
import { SceneHost } from "./SceneHost";
import { HudOverlay } from "./components/HudOverlay";
import { DualHud } from "./components/DualHud";
import { ThemeProvider } from "./themes/ThemeContext";
import { getTheme } from "./themes/themePresets";

type Props = { episode: Episode };

/**
 * Top-level renderer. Scenes are laid out on the timeline from the frame
 * numbers in episode.timed.json; the HUD is a single persistent layer on top
 * so the counter survives across scene cuts.
 */
export const EpisodeComposition: React.FC<Props> = ({ episode }) => {
  const frame = useCurrentFrame();

  // which scene owns the current frame — drives HUD visibility and labels
  const current = episode.scenes.find((scene) => {
    const { startFrame, durationInFrames } = requireSceneTiming(scene);
    return frame >= startFrame && frame < startFrame + durationInFrames;
  });

  return (
    <AbsoluteFill style={{ backgroundColor: getTheme(episode.meta?.theme).ui.bg.base }}>
      {episode.music ? (
        <Audio
          src={staticFile(episode.music.src)}
          volume={episode.music.volume}
          loop
        />
      ) : null}

      {episode.scenes.map((scene) => {
        const { startFrame, durationInFrames } = requireSceneTiming(scene);
        return (
          <Sequence
            key={scene.id}
            from={startFrame}
            durationInFrames={durationInFrames}
            name={`${scene.sceneType} · ${scene.id}`}
          >
            <SceneHost scene={scene} episode={episode} />
          </Sequence>
        );
      })}

      {/* HUD o anki sahnenin temasını giyer */}
      <ThemeProvider id={current?.theme ?? episode.meta?.theme}>
        <HudOverlay
          hud={episode.hud.dual ? { ...episode.hud, enabled: false } : episode.hud}
          dayLabel={current?.dayLabel}
          visible={
            Boolean(current) &&
            !current?.hideHud &&
            current?.sceneType !== "PureStoryScene"
          }
        />
        {episode.hud.dual && current ? (
          <DualHud
            episode={episode}
            current={current}
            visible={!current.hideHud && current.sceneType !== "PureStoryScene"}
          />
        ) : null}
      </ThemeProvider>
    </AbsoluteFill>
  );
};

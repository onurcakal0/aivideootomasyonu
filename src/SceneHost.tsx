import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import type { Episode, Scene } from "./types/episode";
import { findSpeaker } from "./types/episode";
import { CinematicLocationScene } from "./scenes/CinematicLocationScene";
import { ChapterCardScene } from "./scenes/ChapterCardScene";
import { VectorCharacterScene } from "./scenes/VectorCharacterScene";
import { PhoneChatScene } from "./scenes/PhoneChatScene";
import { SplitCallScene } from "./scenes/SplitCallScene";
import { DataReportScene } from "./scenes/DataReportScene";
import { LineAudio } from "./components/LineAudio";
import { KineticSubtitle } from "./components/KineticSubtitle";
import { activeLineAt } from "./components/timeline";
import { ComicGridScene } from "./scenes/ComicGridScene";
import { ArtifactFocusScene } from "./scenes/ArtifactFocusScene";
import { SplitContrastScene } from "./scenes/SplitContrastScene";
import { CctvMonitorScene } from "./scenes/CctvMonitorScene";
import { MapTrackerScene } from "./scenes/MapTrackerScene";
import { PureStoryScene } from "./scenes/PureStoryScene";
import { SceneClockContext } from "./components/EnvironmentStage";
import { PanicLayer } from "./components/PanicLayer";
import { getTheme } from "./themes/themePresets";
import { ThemeProvider, ThemeTexture } from "./themes/ThemeContext";

type Props = { scene: Scene; episode: Episode };

const SceneVisual: React.FC<Props> = ({ scene, episode }) => {
  switch (scene.sceneType) {
    case "CinematicLocationScene":
      return <CinematicLocationScene scene={scene} episode={episode} />;
    case "ChapterCard":
      return <ChapterCardScene scene={scene} />;
    case "VectorCharacterScene":
      return <VectorCharacterScene scene={scene} episode={episode} />;
    case "PhoneChatScene":
      return <PhoneChatScene scene={scene} episode={episode} />;
    case "SplitCallScene":
      return <SplitCallScene scene={scene} episode={episode} />;
    case "DataReportScene":
      return <DataReportScene scene={scene} />;
    case "ComicGridScene":
      return <ComicGridScene scene={scene} />;
    case "ArtifactFocusScene":
      return <ArtifactFocusScene scene={scene} />;
    case "SplitContrastScene":
      return <SplitContrastScene scene={scene} />;
    case "CctvMonitorScene":
      return <CctvMonitorScene scene={scene} />;
    case "MapTrackerScene":
      return <MapTrackerScene scene={scene} />;
    case "PureStoryScene":
      return <PureStoryScene scene={scene} />;
    default: {
      // exhaustiveness guard — a new sceneType must be handled above
      const never: never = scene;
      throw new Error(`Unhandled scene: ${JSON.stringify(never)}`);
    }
  }
};

/**
 * Renders one scene plus the two layers every scene shares:
 * its line audio and the kinetic subtitle track.
 */
export const SceneHost: React.FC<Props> = ({ scene, episode }) => {
  const frame = useCurrentFrame();
  const active = activeLineAt(scene.lines, frame);
  const speaker = active ? findSpeaker(episode, active.line.speaker) : undefined;

  const showSubtitle =
    episode.subtitles.enabled &&
    active !== null &&
    active.line.subtitle !== false &&
    scene.sceneType !== "ChapterCard";

  // eski bölümlerde (meta yok) kamera davranışı birebir korunur
  const clock = episode.meta ? (scene.durationInFrames ?? null) : null;

  return (
    <ThemeProvider id={scene.theme ?? episode.meta?.theme}>
    <AbsoluteFill>
      <SceneClockContext.Provider value={clock}>
        <PanicLayer level={scene.panicLevel ?? 0}>
          <SceneVisual scene={scene} episode={episode} />
        </PanicLayer>
      </SceneClockContext.Provider>
      <ThemeTexture />
      <LineAudio lines={scene.lines} />
      {showSubtitle && active ? (
        <KineticSubtitle
          text={active.line.text}
          progress={active.progress}
          localFrame={active.localFrame}
          speakerName={speaker?.name}
          tone={speaker?.tone ?? "neutral"}
          maxCharsPerChunk={episode.subtitles.maxCharsPerChunk}
          cinematic={scene.sceneType === "PureStoryScene"}
          onDark={
            !getTheme(scene.theme ?? episode.meta?.theme).dark && scene.timeOfDay === "night"
          }
        />
      ) : null}
    </AbsoluteFill>
    </ThemeProvider>
  );
};

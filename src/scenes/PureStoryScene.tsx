import React from "react";
import { AbsoluteFill } from "remotion";
import type { PureStoryScene as SceneType } from "../types/episode";
import { CastStage } from "../components/CastStage";

type Props = { scene: SceneType };

/** Arayüzsüz sinema: yalnızca mekân, karakterler ve (SceneHost'tan gelen) film altyazısı. */
export const PureStoryScene: React.FC<Props> = ({ scene }) => (
  <AbsoluteFill>
    <CastStage
      location={scene.location}
      variant={scene.locationVariant}
      timeOfDay={scene.timeOfDay ?? "day"}
      atmosphere={scene.atmosphere ?? "none"}
      cameraMove={scene.cameraMove ?? "slow_zoom_in"}
      characters={scene.characters}
      crowd={scene.crowd}
      focusX={scene.focusX}
      lines={scene.lines}
    />
  </AbsoluteFill>
);

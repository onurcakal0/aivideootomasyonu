import React from "react";
import { SceneClockContext, ViewportContext } from "./EnvironmentStage";

type Props = {
  x: number;
  y: number;
  width: number;
  height: number;
  /** Panel kamerasının tamamlanacağı süre (frame). */
  clock: number;
  style?: React.CSSProperties;
  children: React.ReactNode;
  overlay?: React.ReactNode;
};

/** Karenin bir bölgesine kendi başına bir mekân çizen kırpma penceresi. */
export const Panel: React.FC<Props> = ({ x, y, width, height, clock, style, children, overlay }) => (
  <div style={{ position: "absolute", left: x, top: y, width, height, ...style }}>
    <div style={{ position: "relative", width: "100%", height: "100%", overflow: "hidden", borderRadius: "inherit" }}>
      <ViewportContext.Provider value={{ width, height, cover: true }}>
        <SceneClockContext.Provider value={clock}>{children}</SceneClockContext.Provider>
      </ViewportContext.Provider>
    </div>
    {overlay}
  </div>
);

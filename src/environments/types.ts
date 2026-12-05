import type React from "react";
import type { Atmosphere, CameraMove, CharacterAnchor, TimeOfDay } from "./lighting";

export type EnvironmentProps = {
  timeOfDay?: TimeOfDay;
  atmosphere?: Atmosphere;
  cameraMove?: CameraMove;
  /** Mekânın alt türü, ör. School için "classroom" | "hallway". */
  variant?: string;
  /** Karakter katmanı — midground düzlemine yerleşir. */
  children?: React.ReactNode;
  /** Dikey formatta kırpmanın ortalanacağı yatay nokta (1920 koordinatında). */
  focusX?: number;
};

export type EnvironmentModule = {
  Component: React.FC<EnvironmentProps>;
  /** Karakterin duruşuna ve mekânın alt türüne göre perspektif noktası. */
  anchor: (pose?: string, variant?: string) => CharacterAnchor;
  /** Bu mekânın desteklediği alt türler. */
  variants?: string[];
  label: string;
};

import React, { createContext, useContext } from "react";
import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
  Easing,
} from "remotion";
import type {
  Atmosphere as AtmosphereKind,
  CameraMove,
  TimeOfDay,
} from "../environments/lighting";
import { getLighting } from "../environments/lighting";
import { Atmosphere } from "./Atmosphere";
import { hexAlpha } from "../theme";
import { useThemePreset } from "../themes/ThemeContext";

/** Katman derinlik çarpanları — 2.5D hissi bunlardan doğar. */
export const DEPTH = {
  background: 0.3,
  midground: 1.0,
  foreground: 1.4,
} as const;

export type Layer = keyof typeof DEPTH;

/**
 * Mekânlar 1920×1080 koordinatta çizilir. Yatayda kare bu dikdörtgeni birebir
 * kaplar; dikeyde (9:16) "cover" ölçeği 1.78× olurdu ve sahnenin yalnızca dar
 * bir şeridi görünürdü. Bunun yerine kareyi daha geniş bir bantla dolduruyoruz:
 * üstte ve altta kalan boşluk mekânın kendi ışığıyla kapanır, HUD ve altyazı
 * da oraya oturur.
 */
export const PORTRAIT_BAND = 0.66;

export const stageMetrics = (
  width: number,
  height: number,
  focusX?: number,
  /** Panel içi çizim: bant yok, kutu tamamen dolar. */
  cover = false,
) => {
  const portrait = !cover && height > width;
  const scale = portrait
    ? (height * PORTRAIT_BAND) / 1080
    : Math.max(width / 1920, height / 1080);
  const stageW = 1920 * scale;
  const stageH = 1080 * scale;
  return {
    portrait,
    scale,
    stageW,
    stageH,
    left:
      focusX === undefined
        ? (width - stageW) / 2
        : cover
          ? Math.min(0, Math.max(width - stageW, width / 2 - focusX * scale))
          : width / 2 - focusX * scale,
    top: cover ? height - stageH : (height - stageH) / 2,
  };
};

export type Viewport = {
  width: number;
  height: number;
  cover: boolean;
};

/** Bir panelin içine mekân çizerken kare boyutu yerine panel boyutu kullanılır. */
export const ViewportContext = createContext<Viewport | null>(null);

/** Kamera yakınlaşmasının yatay merkezi (sahne yüzdesi); kırpılmış kadrajda kadro dışarı itilmesin. */
export const ZoomOriginContext = createContext(50);

/** Kameranın hızını sahne süresine bağlar (V2 bölümleri ve panel sahneleri). */
export const SceneClockContext = createContext<number | null>(null);

export const useStageViewport = (): Viewport => {
  const override = useContext(ViewportContext);
  const { width, height } = useVideoConfig();
  return override ?? { width, height, cover: false };
};

type Props = {
  /** Mekân zaten tema paletiyle çiziliyorsa renk filtresi uygulanmaz. */
  themed?: boolean;
  timeOfDay?: TimeOfDay;
  atmosphere?: AtmosphereKind;
  cameraMove?: CameraMove;
  /** Gökyüzü, uzak siluet, arka duvar. */
  backgroundLayer?: React.ReactNode;
  /** Binalar, mobilyalar, karakterin bulunduğu düzlem. */
  midgroundLayer?: React.ReactNode;
  /**
   * Midground ile aynı derinlikte ama karakterin ÖNÜNE çizilir — masa tablası,
   * yatak yorganı gibi karakteri kısmen örtmesi gereken parçalar için.
   */
  midgroundFrontLayer?: React.ReactNode;
  /** Pencere çerçevesi, ön plan objeleri. */
  foregroundLayer?: React.ReactNode;
  /** Karakter — midground düzleminde, ama kendi katmanında. */
  children?: React.ReactNode;
  /** Vinyet gücü, 0–1. */
  vignette?: number;
  atmosphereDensity?: number;
  /**
   * Dikey (9:16) formatta kırpmanın ortalanacağı yatay nokta, 1920'lik sahne
   * koordinatında. Verilmezse sahnenin ortası kullanılır — yatay formatta
   * zaten gerekmez.
   */
  focusX?: number;
};

type CameraState = { zoom: number; panX: number; panY: number };

/**
 * Sanal kameranın o frame'deki durumu. Her katman bu değerleri kendi derinlik
 * çarpanıyla ölçekleyerek uygular; uzak katman az, ön katman çok hareket eder.
 */
const useCamera = (move: CameraMove): CameraState => {
  const frame = useCurrentFrame();
  const video = useVideoConfig();
  const durationInFrames = useContext(SceneClockContext) ?? video.durationInFrames;

  // sahne boyunca 0 → 1, yumuşak giriş/çıkışla
  const linear = interpolate(frame, [0, Math.max(1, durationInFrames)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const eased = interpolate(linear, [0, 1], [0, 1], {
    easing: Easing.inOut(Easing.quad),
  });

  switch (move) {
    case "slow_zoom_in":
      return { zoom: 1 + eased * 0.12, panX: 0, panY: -eased * 10 };
    case "slow_zoom_out":
      return { zoom: 1.12 - eased * 0.12, panX: 0, panY: eased * 10 };
    case "pan_left":
      return { zoom: 1.06, panX: -eased * 72, panY: 0 };
    case "pan_right":
      return { zoom: 1.06, panX: eased * 72, panY: 0 };
    case "dramatic_push":
      // başta yavaş, sonra sert itiş
      return {
        zoom:
          1 +
          interpolate(linear, [0, 1], [0, 0.3], {
            easing: Easing.in(Easing.cubic),
          }),
        panX: 0,
        panY: -eased * 26,
      };
    case "static":
    default:
      return { zoom: 1, panX: 0, panY: 0 };
  }
};

const LayerBox: React.FC<{
  depth: number;
  camera: CameraState;
  children?: React.ReactNode;
}> = ({ depth, camera, children }) => {
  // her katman biraz büyük çizilir, böylece pan sırasında kenar açılmaz
  const overscan = 1.08;
  const scale = overscan * (1 + (camera.zoom - 1) * depth);
  const originX = useContext(ZoomOriginContext);
  return (
    <AbsoluteFill
      style={{
        transform: `translate3d(${camera.panX * depth}px, ${
          camera.panY * depth
        }px, 0) scale(${scale})`,
        transformOrigin: `${originX}% 55%`,
        willChange: "transform",
      }}
    >
      {children}
    </AbsoluteFill>
  );
};

/**
 * Bütün mekânları saran sinematik kapsayıcı: üç paralaks katman, sanal kamera,
 * saate bağlı renk filtresi, atmosfer efektleri ve vinyet.
 *
 * Mekân bileşenleri (`src/environments/`) bu bileşeni kullanır; sahneler
 * doğrudan mekân bileşenini çağırır.
 */
export const EnvironmentStage: React.FC<Props> = ({
  timeOfDay = "day",
  atmosphere = "none",
  cameraMove = "static",
  backgroundLayer,
  midgroundLayer,
  midgroundFrontLayer,
  foregroundLayer,
  children,
  vignette = 1,
  atmosphereDensity = 1,
  focusX,
  themed = false,
}) => {
  const camera = useCamera(cameraMove);
  const lighting = getLighting(timeOfDay);
  const { width, height, cover } = useStageViewport();
  const preset = useThemePreset();
  const noir = preset.id === "noir_dark";
  // açık temada gece: tema kalır, ışık söner
  const dusk = !preset.dark && timeOfDay === "night";
  const bandColor = noir ? "#0B0D12" : dusk ? "#101830" : preset.band;

  // koyu çizilmiş mekânları temaya çek; karakter katmanı filtrelenmez
  const tint = (node: React.ReactNode) =>
    themed || preset.sceneFilter === "none" ? (
      node
    ) : (
      <AbsoluteFill style={{ filter: dusk ? "saturate(0.95) brightness(1.12)" : preset.sceneFilter }}>{node}</AbsoluteFill>
    );

  // Katmanlar 1920×1080'lik tam sahne dikdörtgenine çizilir; kare bu
  // dikdörtgeni kırpar. Dikey formatta genişlik kırpıldığı için focusX,
  // kırpma penceresini o noktaya kaydırır ve karakter ortada kalır.
  const {
    portrait,
    stageW,
    stageH,
    left: stageLeft,
    top: stageTop,
  } = stageMetrics(width, height, focusX, cover);

  const band = (a: number) => hexAlpha(bandColor, a);

  return (
    <AbsoluteFill
      style={{
        overflow: "hidden",
        // dikeydeki üst/alt bantlar mekânın kendi ışığıyla dolar
        // bantlar her zaman koyu: mekânın kendi göğü bantla eşleşmediğinde
        // yatay bir dikiş izi oluşuyordu
        background: !noir
          ? bandColor
          : portrait
            ? `linear-gradient(180deg, #0B0D12 0%, #0E1015 50%, #090B0F 100%)`
            : "#0E1015",
      }}
    >
      <div
        style={{
          position: "absolute",
          left: stageLeft,
          top: stageTop,
          width: stageW,
          height: stageH,
        }}
      >
      <LayerBox depth={DEPTH.background} camera={camera}>
        {tint(backgroundLayer)}
      </LayerBox>

      <LayerBox depth={DEPTH.midground} camera={camera}>
        {tint(midgroundLayer)}
        {children}
        {tint(midgroundFrontLayer)}
      </LayerBox>

      {/* atmosfer midground ile foreground arasında: karakterin önünde,
          pencere çerçevesinin arkasında */}
      <LayerBox depth={1.15} camera={camera}>
        <Atmosphere
          kind={atmosphere}
          lighting={lighting}
          density={atmosphereDensity}
        />
      </LayerBox>

      <LayerBox depth={DEPTH.foreground} camera={camera}>
        {tint(foregroundLayer)}
      </LayerBox>
      </div>

      {portrait ? (
        <AbsoluteFill
          style={{
            pointerEvents: "none",
            background: `linear-gradient(180deg, ${band(1)} 0%, ${band(0.96)} ${
              (100 * stageTop) / height - 1
            }%, ${band(0)} ${
              (100 * stageTop) / height + 9
            }%, ${band(0)} ${
              (100 * (stageTop + stageH)) / height - 9
            }%, ${band(0.97)} ${
              (100 * (stageTop + stageH)) / height + 1
            }%, ${noir ? "rgba(9,11,15,1)" : band(1)} 100%)`,
          }}
        />
      ) : null}

      {/* saat filtresi — bütün katmanları tek bir renge bağlar */}
      <AbsoluteFill
        style={{
          background: noir ? lighting.grade : preset.grade.color,
          opacity: noir ? lighting.gradeOpacity : dusk ? 0 : preset.grade.opacity,
          mixBlendMode: noir ? "overlay" : preset.grade.blend,
          pointerEvents: "none",
        }}
      />

      {/* vinyet — kamerayla hareket etmez, lens gibi sabit durur */}
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          background: noir
            ? `radial-gradient(1500px 950px at 50% 48%, rgba(0,0,0,0) 42%, ${hexAlpha(
                "#000000",
                0.62 * vignette,
              )} 100%)`
            : dusk
              ? "radial-gradient(1500px 950px at 50% 48%, rgba(4,8,20,0) 40%, rgba(4,8,20,0.6) 100%)"
              : preset.vignette,
          opacity: noir ? 1 : vignette,
        }}
      />
    </AbsoluteFill>
  );
};

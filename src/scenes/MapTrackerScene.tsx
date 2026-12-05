import React from "react";
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { MapTrackerScene as SceneType } from "../types/episode";
import { useThemePreset } from "../themes/ThemeContext";
import { mix } from "../themes/themePresets";
import { noise } from "../components/timeline";

type Props = { scene: SceneType };
type P = { x: number; y: number };

/** Kırıklı bir hat üzerinde 0..1 oranındaki nokta. */
const along = (points: P[], t: number): P => {
  const lengths = points.slice(1).map((p, i) => Math.hypot(p.x - points[i]!.x, p.y - points[i]!.y));
  let rest = t * lengths.reduce((a, b) => a + b, 0);
  for (let i = 0; i < lengths.length; i++) {
    const len = lengths[i]!;
    if (rest <= len || i === lengths.length - 1) {
      const k = len ? Math.min(1, rest / len) : 1;
      const a = points[i]!;
      const b = points[i + 1]!;
      return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
    }
    rest -= len;
  }
  return points[0]!;
};

/** Minimalist şehir haritası: iki nokta arasında çizilen rota ve ilerleyen pin. */
export const MapTrackerScene: React.FC<Props> = ({ scene }) => {
  const frame = useCurrentFrame();
  const video = useVideoConfig();
  const { width, height, fps } = video;
  const total = scene.durationInFrames ?? video.durationInFrames;
  const preset = useThemePreset();
  const c = preset.world;
  const { ui } = preset;

  // noktalar HUD ve altyazı bantlarının dışında kalan güvenli alana oturur
  const place = (p: { x: number; y: number }): P => ({
    x: 130 + (p.x / 100) * (width - 260),
    y: height * 0.2 + (p.y / 100) * height * 0.5,
  });
  const a = place(scene.from);
  const b = place(scene.to);
  const midY = a.y + (b.y - a.y) * 0.55;
  const bendX = a.x + (b.x - a.x) * 0.5;
  const route: P[] = [a, { x: a.x, y: midY }, { x: bendX, y: midY }, { x: bendX, y: b.y }, b];
  const d = route.map((p, i) => `${i ? "L" : "M"}${p.x} ${p.y}`).join(" ");

  const t = interpolate(frame, [8, Math.max(20, total * 0.85)], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.quad) });
  const pin = along(route, t);
  const zoom = 1.03 + (frame / Math.max(1, total)) * 0.06;

  const land = mix(c.wall, c.floor, 0.2);
  const street = preset.dark ? mix(c.wallAlt, "#FFFFFF", 0.1) : "#FFFFFF";
  const cell = 150;

  const Label: React.FC<{ p: P; text: string; color: string; delay: number }> = ({ p, text, color, delay }) => (
    <div style={{ position: "absolute", left: p.x, top: p.y + 34, transform: `translateX(-50%) scale(${spring({ frame: frame - delay, fps, config: { damping: 15, stiffness: 240, mass: 0.6 } })})`, whiteSpace: "nowrap", padding: "12px 24px", borderRadius: ui.radius.md, background: ui.glass.fill, border: `3px solid ${color}`, boxShadow: ui.shadow.card, fontFamily: ui.font.sans, fontSize: 32, fontWeight: 700, color: ui.text.primary }}>
      {text}
    </div>
  );

  return (
    <AbsoluteFill style={{ backgroundColor: land }}>
      <AbsoluteFill style={{ transform: `scale(${zoom})` }}>
        <svg width={width} height={height}>
          {new Array(Math.ceil(width / cell) * Math.ceil(height / cell)).fill(0).map((_, i) => {
            const cols = Math.ceil(width / cell);
            const x = (i % cols) * cell;
            const y = Math.floor(i / cols) * cell;
            const n = noise(i * 3.1);
            const park = n > 0.87;
            return (
              <g key={i}>
                <rect x={x + 9} y={y + 9} width={cell - 18} height={cell - 18} rx={14} fill={park ? mix(c.foliageAlt, land, 0.3) : mix(c.wallAlt, land, noise(i) * 0.6)} />
                {park
                  ? [0, 1, 2].map((k) => <circle key={k} cx={x + 40 + k * 34} cy={y + 50 + noise(i + k) * 55} r={17} fill={c.foliage} opacity={0.8} />)
                  : n > 0.35 && <rect x={x + 28} y={y + 28} width={40 + n * 50} height={30 + noise(i * 7) * 50} rx={6} fill={c.furnitureAlt} opacity={0.3} />}
              </g>
            );
          })}
          {/* ana caddeler */}
          <path d={`M-20 ${height * 0.37} H${width + 20} M${width * 0.31} -20 V${height + 20} M-20 ${height * 0.81} L${width + 20} ${height * 0.59}`} stroke={street} strokeWidth={34} fill="none" />
          <path d={`M-40 ${height * 0.62} C ${width * 0.3} ${height * 0.55}, ${width * 0.6} ${height * 0.78}, ${width + 40} ${height * 0.7}`} stroke={c.glass} strokeWidth={90} fill="none" />
          <path d={d} fill="none" stroke={c.line} strokeOpacity={0.2} strokeWidth={22} strokeDasharray="4 20" strokeLinecap="round" />
          <path d={d} fill="none" stroke={c.alert} strokeWidth={18} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - t} />
          {[a, b].map((p, i) => (
            <circle key={i} cx={p.x} cy={p.y} r={23} fill={i ? c.warm : c.cool} stroke="#FFFFFF" strokeWidth={8} />
          ))}
          <circle cx={pin.x} cy={pin.y} r={26 + (frame % 30) * 2} fill="none" stroke={c.alert} strokeWidth={5} opacity={1 - (frame % 30) / 30} />
          <g transform={`translate(${pin.x} ${pin.y - Math.abs(Math.sin(frame / 8)) * 12})`}>
            <path d="M0 0 C-14 -30 -44 -46 -44 -80 A44 44 0 1 1 44 -80 C44 -46 14 -30 0 0 Z" fill={c.alert} stroke="#FFFFFF" strokeWidth={7} />
            <circle cx={0} cy={-80} r={17} fill="#FFFFFF" />
          </g>
        </svg>
        <Label p={a} text={scene.from.label} color={c.cool} delay={2} />
        <Label p={b} text={scene.to.label} color={c.warm} delay={12} />
      </AbsoluteFill>
      {scene.title ? (
        <div style={{ position: "absolute", top: 170, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
          <div style={{ padding: "16px 36px", borderRadius: ui.radius.md, background: ui.glass.fill, border: ui.glass.border, boxShadow: ui.shadow.card, fontFamily: preset.displayFont, fontSize: 44, fontWeight: 800, color: ui.text.primary }}>{scene.title}</div>
        </div>
      ) : null}
      {scene.distanceLabel || scene.etaLabel ? (
        <div style={{ position: "absolute", bottom: height > width ? 390 : 230, left: 0, right: 0, display: "flex", justifyContent: "center", gap: 22 }}>
          {[scene.distanceLabel, scene.etaLabel].filter(Boolean).map((text) => (
            <div key={text} style={{ padding: "18px 34px", borderRadius: ui.radius.pill, background: ui.glass.fill, border: ui.glass.border, boxShadow: ui.shadow.card, fontFamily: ui.font.mono, fontSize: 40, fontWeight: 700, color: ui.text.primary }}>{text}</div>
          ))}
        </div>
      ) : null}
      <AbsoluteFill style={{ background: preset.vignette }} />
    </AbsoluteFill>
  );
};

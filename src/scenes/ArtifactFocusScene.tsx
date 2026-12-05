import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { ArtifactFocusScene as SceneType, ArtifactVariant } from "../types/episode";
import { useThemePreset } from "../themes/ThemeContext";
import { mix } from "../themes/themePresets";
import { hexAlpha } from "../theme";
import { noise } from "../components/timeline";
import { revealFrame } from "./sceneUtils";

type Props = { scene: SceneType };

const INK = "#231C16";
const HAND = '"Bradley Hand", "Noteworthy", "Comic Sans MS", cursive';
const NEWS = '"Iowan Old Style", Georgia, serif';
const MONO = '"Courier New", ui-monospace, monospace';
const SANS = '"Helvetica Neue", Arial, sans-serif';

/** Metnin içindeki vurgulanacak parçayı elle çizilmiş daire/çizgiyle işaretler. */
const Marked: React.FC<{ text: string; scene: SceneType; draw: number; color: string }> = ({ text, scene, draw, color }) => {
  const target = scene.highlight;
  const at = target ? text.indexOf(target) : -1;
  if (!target || at < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <span style={{ position: "relative", display: "inline-block", whiteSpace: "nowrap" }}>
        {target}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{ position: "absolute", left: "-12%", width: "124%", overflow: "visible", clipPath: `inset(-40% ${100 - draw * 100}% -40% -10%)`, ...(scene.mark === "circle" ? { top: "-28%", height: "156%" } : { top: "88%", height: "34%" }) }}>
          <path
            d={scene.mark === "circle" ? "M12 24 C40 -6 98 6 97 48 C96 94 34 108 8 78 C-10 50 14 8 66 8" : "M3 30 Q50 6 97 26 M10 76 Q52 56 92 70"}
            fill="none"
            stroke={color}
            strokeWidth={6}
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </span>
      {text.slice(at + target.length)}
    </>
  );
};

type ObjectProps = { scene: SceneType; draw: number; paper: string; accent: string; cool: string };

const zigzag = (n: number): string =>
  `polygon(0 0, 100% 0, 100% 98%, ${new Array(n).fill(0).map((_, i) => `${100 - ((i + 0.5) / n) * 100}% 100%, ${100 - ((i + 1) / n) * 100}% 98%`).join(", ")})`;

const torn = `polygon(0 2%, 8% 0, 19% 1.6%, 33% 0, 51% 1.4%, 68% 0, 84% 1.8%, 100% 0, 99% 34%, 100% 66%, 99% 100%, 86% 98%, 70% 100%, 52% 98.4%, 35% 100%, 18% 98%, 0 100%, 1% 63%, 0 31%)`;

const Barcode: React.FC<{ width: number; height: number }> = ({ width, height }) => (
  <svg width={width} height={height}>
    {new Array(Math.floor(width / 9)).fill(0).map((_, i) => (
      <rect key={i} x={i * 9} width={2 + Math.floor(noise(i * 4.4) * 5)} height={height} fill={INK} />
    ))}
  </svg>
);

const ArtifactBody: Record<ArtifactVariant, React.FC<ObjectProps>> = {
  handwritten_note: ({ scene, draw, paper, accent }) => {
    const m = (t: string) => <Marked text={t} scene={scene} draw={draw} color={accent} />;
    return (
      <div style={{ width: 800, minHeight: 920, padding: "80px 64px 70px 108px", background: `repeating-linear-gradient(180deg, transparent 0 77px, rgba(70,110,160,0.28) 77px 80px), ${paper}`, fontFamily: HAND, color: "#1D2B52", position: "relative" }}>
        <div style={{ position: "absolute", left: 80, top: 0, bottom: 0, width: 3, background: hexAlpha(accent, 0.5) }} />
        <div style={{ fontSize: 66, fontWeight: 700, lineHeight: "80px" }}>{m(scene.title)}</div>
        {scene.body.map((line, i) => <div key={i} style={{ fontSize: 52, lineHeight: "80px" }}>{m(line)}</div>)}
        {scene.footer ? <div style={{ marginTop: 80, textAlign: "right", fontSize: 50 }}>{m(scene.footer)}</div> : null}
      </div>
    );
  },
  newspaper_clip: ({ scene, draw, paper, accent }) => {
    const m = (t: string) => <Marked text={t} scene={scene} draw={draw} color={accent} />;
    return (
      <div style={{ width: 860, padding: "60px 56px 70px", background: mix(paper, "#C9BFA8", 0.35), clipPath: torn, fontFamily: NEWS, color: INK }}>
        <div style={{ borderTop: `5px solid ${INK}`, borderBottom: `2px solid ${INK}`, padding: "10px 0", textAlign: "center", fontSize: 30, letterSpacing: 8 }}>ŞEHİR GAZETESİ</div>
        <div style={{ marginTop: 34, fontSize: 70, fontWeight: 900, lineHeight: 1.08 }}>{m(scene.title)}</div>
        <div style={{ marginTop: 30, height: 290, background: `linear-gradient(160deg, #8B8579, #4E4A43)`, position: "relative", overflow: "hidden" }}>
          <div style={{ position: "absolute", left: 300, top: 70, width: 130, height: 130, borderRadius: 999, background: "#2C2924" }} />
          <div style={{ position: "absolute", left: 240, top: 205, width: 250, height: 150, borderRadius: "120px 120px 0 0", background: "#2C2924" }} />
        </div>
        {scene.body.map((line, i) => <div key={i} style={{ marginTop: 24, fontSize: 36, lineHeight: 1.45 }}>{m(line)}</div>)}
        {[96, 100, 92, 70].map((w, i) => <div key={i} style={{ marginTop: 18, height: 12, width: `${w}%`, background: "rgba(35,28,22,0.26)" }} />)}
        {scene.footer ? <div style={{ marginTop: 28, fontSize: 28, fontStyle: "italic" }}>{m(scene.footer)}</div> : null}
      </div>
    );
  },
  receipt_bill: ({ scene, draw, paper, accent }) => {
    const m = (t: string) => <Marked text={t} scene={scene} draw={draw} color={accent} />;
    const rule = <div style={{ margin: "28px 0", borderTop: `4px dashed ${hexAlpha(INK, 0.5)}` }} />;
    return (
      <div style={{ width: 640, padding: "60px 46px 90px", background: paper, clipPath: zigzag(16), fontFamily: MONO, color: INK }}>
        <div style={{ textAlign: "center", fontSize: 46, fontWeight: 700 }}>{m(scene.title)}</div>
        {rule}
        {scene.body.map((line, i) => <div key={i} style={{ fontSize: 33, lineHeight: 1.9 }}>{m(line)}</div>)}
        {rule}
        {scene.footer ? <div style={{ fontSize: 42, fontWeight: 700, textAlign: "right" }}>{m(scene.footer)}</div> : null}
        <div style={{ marginTop: 40, display: "flex", justifyContent: "center" }}><Barcode width={430} height={80} /></div>
      </div>
    );
  },
  train_ticket: ({ scene, draw, paper, accent, cool }) => {
    const m = (t: string) => <Marked text={t} scene={scene} draw={draw} color={accent} />;
    return (
      <div style={{ width: 920, background: paper, borderRadius: 30, overflow: "hidden", fontFamily: SANS, color: INK }}>
        <div style={{ background: cool, color: "#FFF", padding: "28px 48px", fontSize: 32, fontWeight: 800, letterSpacing: 6 }}>DEMİRYOLU · BİLET</div>
        <div style={{ padding: "44px 48px" }}>
          <div style={{ fontSize: 60, fontWeight: 900 }}>{m(scene.title)}</div>
          <div style={{ marginTop: 26, display: "grid", gridTemplateColumns: "1fr 1fr", gap: "22px 30px" }}>
            {scene.body.map((line, i) => <div key={i} style={{ fontSize: 36, fontWeight: 600 }}>{m(line)}</div>)}
          </div>
        </div>
        <div style={{ borderTop: `5px dashed ${hexAlpha(INK, 0.4)}`, padding: "34px 48px 40px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 20 }}>
          <Barcode width={330} height={90} />
          {scene.footer ? <div style={{ fontSize: 34, fontFamily: MONO, fontWeight: 700 }}>{m(scene.footer)}</div> : null}
        </div>
      </div>
    );
  },
  id_card: ({ scene, draw, paper, accent, cool }) => {
    const m = (t: string) => <Marked text={t} scene={scene} draw={draw} color={accent} />;
    return (
      <div style={{ width: 920, background: paper, borderRadius: 40, overflow: "hidden", fontFamily: SANS, color: INK, border: `3px solid ${hexAlpha(INK, 0.2)}` }}>
        <div style={{ background: cool, height: 96, color: "#FFF", fontSize: 32, fontWeight: 800, letterSpacing: 5, display: "flex", alignItems: "center", padding: "0 44px" }}>KİMLİK KARTI</div>
        <div style={{ display: "flex", gap: 40, padding: 44 }}>
          <svg width={270} height={340} viewBox="0 0 270 340" style={{ flexShrink: 0, background: "#C9D2DC", borderRadius: 14 }}>
            <circle cx={135} cy={130} r={70} fill="#6D7886" />
            <path d="M25 340 Q35 222 135 222 Q235 222 245 340 Z" fill="#6D7886" />
          </svg>
          <div>
            <div style={{ fontSize: 52, fontWeight: 900 }}>{m(scene.title)}</div>
            {scene.body.map((line, i) => <div key={i} style={{ marginTop: 20, fontSize: 34 }}>{m(line)}</div>)}
          </div>
        </div>
        {scene.footer ? <div style={{ padding: "0 44px 40px", fontFamily: MONO, fontSize: 34, letterSpacing: 3 }}>{m(scene.footer)}</div> : null}
      </div>
    );
  },
  sticky_note: ({ scene, draw, accent }) => {
    const m = (t: string) => <Marked text={t} scene={scene} draw={draw} color={accent} />;
    return (
      <div style={{ width: 780, minHeight: 780, padding: "110px 70px 70px", background: "linear-gradient(170deg, #FFE97A, #F7D64B)", fontFamily: HAND, color: INK, position: "relative", textAlign: "center" }}>
        <div style={{ position: "absolute", left: 270, top: -30, width: 240, height: 80, background: "rgba(255,255,255,0.55)", transform: "rotate(-3deg)" }} />
        <div style={{ fontSize: 78, fontWeight: 700, lineHeight: 1.2 }}>{m(scene.title)}</div>
        {scene.body.map((line, i) => <div key={i} style={{ marginTop: 30, fontSize: 56, lineHeight: 1.35 }}>{m(line)}</div>)}
        {scene.footer ? <div style={{ marginTop: 56, fontSize: 46, textAlign: "right" }}>{m(scene.footer)}</div> : null}
      </div>
    );
  },
  envelope: ({ scene, draw, paper, accent }) => {
    const m = (t: string) => <Marked text={t} scene={scene} draw={draw} color={accent} />;
    const tone = mix(paper, "#C8A97C", 0.45);
    return (
      <div style={{ width: 920, height: 640, background: tone, borderRadius: 12, position: "relative", fontFamily: HAND, color: INK, border: `3px solid ${hexAlpha(INK, 0.25)}` }}>
        <svg width="100%" height="100%" viewBox="0 0 920 640" style={{ position: "absolute", inset: 0 }}>
          <path d="M0 0 L460 270 L920 0" fill={mix(tone, "#000000", 0.07)} stroke={INK} strokeOpacity={0.3} strokeWidth={3} />
          <path d="M0 640 L360 330 M920 640 L560 330" stroke={INK} strokeOpacity={0.18} strokeWidth={3} />
          <circle cx={460} cy={262} r={46} fill={accent} />
        </svg>
        <div style={{ position: "absolute", right: 40, top: 36, width: 130, height: 160, background: paper, border: `8px dotted ${tone}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 70 }}>✦</div>
        <div style={{ position: "absolute", left: 70, right: 60, top: 350 }}>
          <div style={{ fontSize: 56, fontWeight: 700 }}>{m(scene.title)}</div>
          {scene.body.map((line, i) => <div key={i} style={{ marginTop: 6, fontSize: 40 }}>{m(line)}</div>)}
          {scene.footer ? <div style={{ marginTop: 16, fontSize: 32, textAlign: "right" }}>{m(scene.footer)}</div> : null}
        </div>
      </div>
    );
  },
};

/** Yakın plan nesne anlatımı: masada ya da elde duran fiziksel bir kanıt. */
export const ArtifactFocusScene: React.FC<Props> = ({ scene }) => {
  const frame = useCurrentFrame();
  const video = useVideoConfig();
  const { width, height, fps } = video;
  const total = scene.durationInFrames ?? video.durationInFrames;
  const preset = useThemePreset();
  const c = preset.world;
  const portrait = height > width;
  const hand = scene.surface === "hand";

  const drop = spring({ frame, fps, config: { damping: 17, stiffness: 130, mass: 0.9 } });
  const markAt = scene.highlightAfterLine ? revealFrame(scene.lines, scene.highlightAfterLine, 0, 0) : Math.round(total * 0.38);
  const draw = interpolate(frame - markAt, [0, 18], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const push = 1 + (frame / Math.max(1, total)) * 0.07;
  const fit = portrait ? 1 : 0.68;
  const Item = ArtifactBody[scene.variant];
  const skin = "#D9A67E";

  return (
    <AbsoluteFill style={{ backgroundColor: hand ? c.wall : c.furniture, overflow: "hidden" }}>
      {hand ? (
        <AbsoluteFill style={{ background: `radial-gradient(900px 900px at 50% 40%, ${c.wallAlt}, ${mix(c.wall, "#000000", 0.35)})`, filter: "blur(2px)" }} />
      ) : (
        <svg width={width} height={height}>
          {new Array(46).fill(0).map((_, i) => {
            const y = (i / 46) * height;
            return <path key={i} d={`M-20 ${y} C ${width * 0.3} ${y + noise(i) * 40 - 20}, ${width * 0.7} ${y + noise(i + 9) * 40 - 20}, ${width + 20} ${y}`} stroke={i % 7 === 0 ? c.line : mix(c.furniture, "#000000", 0.3)} strokeOpacity={i % 7 === 0 ? 0.35 : 0.45} strokeWidth={i % 7 === 0 ? 5 : 2 + noise(i * 2) * 4} fill="none" />;
          })}
        </svg>
      )}
      <AbsoluteFill style={{ background: `radial-gradient(760px 900px at 50% 38%, ${hexAlpha(c.light, preset.dark ? 0.3 : 0.42)}, transparent 75%)` }} />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", paddingBottom: portrait ? 230 : 130 }}>
        <div style={{ position: "relative", flexShrink: 0, transform: `translateY(${(1 - drop) * 190}px) rotate(${(hand ? -3 : -2) + (1 - drop) * 9 + Math.sin(frame / 41) * (hand ? 0.9 : 0.15)}deg) scale(${fit * push * (1.1 - drop * 0.1)})`, opacity: Math.min(1, drop * 1.6) }}>
          <div style={{ filter: "drop-shadow(0 40px 46px rgba(0,0,0,0.42))" }}>
            <Item scene={scene} draw={draw} paper={c.paper} accent={c.alert} cool={c.cool} />
          </div>
          {hand ? (
            <svg width={900} height={430} viewBox="0 0 900 430" style={{ position: "absolute", left: "50%", marginLeft: -450, bottom: -290, overflow: "visible" }}>
              <g fill={skin} stroke={mix(skin, "#000000", 0.4)} strokeWidth={6}>
                {/* baş parmaklar nesnenin önünde, avuç altında */}
                <path d="M-10 430 C30 300 40 200 110 150 C160 118 214 130 218 168 C222 204 170 200 150 238 C132 280 190 330 200 430 Z" />
                <path d="M910 430 C870 300 860 200 790 150 C740 118 686 130 682 168 C678 204 730 200 750 238 C768 280 710 330 700 430 Z" />
              </g>
            </svg>
          ) : null}
        </div>
      </AbsoluteFill>
      <AbsoluteFill style={{ background: preset.vignette }} />
    </AbsoluteFill>
  );
};

import React from "react";
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { Episode, Line, PhoneChatScene } from "../../types/episode";
import { requireLineTiming } from "../../types/episode";
import { Backdrop } from "../../components/Backdrop";
import { useThemePreset } from "../../themes/ThemeContext";
import { hexAlpha } from "../../theme";

type Props = { scene: PhoneChatScene; episode: Episode };

type ViewProps = {
  scene: PhoneChatScene;
  /** Görünür olmuş mesajlar ve her birinin yaşı (frame). */
  items: { line: Line; age: number }[];
  frame: number;
  pop: (age: number) => number;
};

const W = 640;
const H = 1240;

const usePop = () => {
  const { fps } = useVideoConfig();
  return (age: number) => spring({ frame: age, fps, config: { damping: 18, stiffness: 230, mass: 0.7 } });
};

const rise = (p: number): React.CSSProperties => ({ opacity: p, transform: `translateY(${(1 - p) * 26}px)` });

const Avatar: React.FC<{ name: string; size: number }> = ({ name, size }) => {
  const { ui } = useThemePreset();
  return (
    <div style={{ width: size, height: size, borderRadius: 999, background: hexAlpha(ui.accent.violet, 0.22), border: `3px solid ${hexAlpha(ui.accent.violet, 0.6)}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: size * 0.38, fontWeight: 700, color: ui.text.primary }}>
      {name.slice(0, 2).toLocaleUpperCase("tr-TR")}
    </div>
  );
};

const IncomingCall: React.FC<ViewProps> = ({ scene, items, frame }) => {
  const { ui } = useThemePreset();
  const last = items[items.length - 1];
  return (
    <div style={{ height: "100%", display: "flex", flexDirection: "column", alignItems: "center", padding: "150px 50px 80px", textAlign: "center" }}>
      <div style={{ fontSize: 28, letterSpacing: 5, textTransform: "uppercase", color: ui.text.muted }}>Gelen arama</div>
      <div style={{ position: "relative", marginTop: 90 }}>
        {[0, 1, 2].map((i) => {
          const t = ((frame + i * 14) % 42) / 42;
          return <div key={i} style={{ position: "absolute", inset: -t * 90, borderRadius: 999, border: `4px solid ${ui.accent.green}`, opacity: (1 - t) * 0.55 }} />;
        })}
        <Avatar name={scene.contactName} size={250} />
      </div>
      <div style={{ marginTop: 110, fontSize: 68, fontWeight: 700, color: ui.text.primary }}>{scene.contactName}</div>
      {scene.contactStatus ? <div style={{ marginTop: 14, fontSize: 32, color: ui.text.secondary }}>{scene.contactStatus}</div> : null}
      {last ? <div style={{ marginTop: 46, fontSize: 34, fontStyle: "italic", color: ui.text.secondary }}>“{last.line.text}”</div> : null}
      <div style={{ marginTop: "auto", display: "flex", gap: 210 }}>
        {[
          { color: "#E5484D", turn: 135, label: "Reddet" },
          { color: "#30A46C", turn: 0, label: "Yanıtla" },
        ].map((b, i) => (
          <div key={b.label}>
            <div style={{ width: 130, height: 130, borderRadius: 999, background: b.color, display: "flex", alignItems: "center", justifyContent: "center", transform: i ? `rotate(${Math.sin(frame / 2.4) * (frame % 40 < 18 ? 9 : 0)}deg)` : undefined }}>
              <svg width={62} height={62} viewBox="0 0 24 24" style={{ transform: `rotate(${b.turn}deg)` }}>
                <path fill="#FFF" d="M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.2.2 2.4.6 3.6.1.3 0 .7-.2 1z" />
              </svg>
            </div>
            <div style={{ marginTop: 16, fontSize: 26, color: ui.text.secondary }}>{b.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

const BankApp: React.FC<ViewProps> = ({ scene, items, pop }) => {
  const { ui, ink } = useThemePreset();
  return (
    <div style={{ padding: "90px 36px" }}>
      <div style={{ fontSize: 34, fontWeight: 700, color: ui.text.primary }}>{scene.contactName}</div>
      <div style={{ marginTop: 30, borderRadius: 34, padding: "40px 38px", background: `linear-gradient(135deg, ${ui.accent.violet}, ${hexAlpha(ui.accent.violet, 0.65)})`, color: "#FFF" }}>
        <div style={{ fontSize: 26, opacity: 0.8 }}>{scene.contactStatus ?? "Kullanılabilir bakiye"}</div>
        <div style={{ marginTop: 12, fontSize: 62, whiteSpace: "nowrap", fontWeight: 800, fontFamily: ui.font.mono }}>{scene.amount ?? "₺ 0,00"}</div>
      </div>
      <div style={{ marginTop: 44, fontSize: 26, letterSpacing: 3, color: ui.text.muted }}>SON HAREKETLER</div>
      {items.map(({ line, age }) => {
        const out = line.text.includes("-") || line.text.includes("borç");
        return (
          <div key={line.id} style={{ ...rise(pop(age)), marginTop: 20, padding: "28px 28px", borderRadius: 24, background: hexAlpha(ink, 0.07), borderLeft: `9px solid ${out ? ui.accent.coral : ui.accent.green}`, fontSize: 34, fontWeight: 600, color: ui.text.primary }}>
            {line.text}
          </div>
        );
      })}
    </div>
  );
};

const NewsBreaking: React.FC<ViewProps> = ({ scene, items, frame, pop }) => {
  const { ui, displayFont } = useThemePreset();
  const [head, ...rest] = items;
  const ticker = items.map((i) => i.line.text).join("   •   ") || scene.contactName;
  return (
    <div style={{ height: "100%", display: "flex", flexDirection: "column" }}>
      <div style={{ padding: "84px 36px 26px", fontSize: 38, fontWeight: 800, color: ui.text.primary }}>{scene.contactName}</div>
      <div style={{ background: "#C8102E", color: "#FFF", padding: "24px 36px", fontSize: 52, fontWeight: 900, letterSpacing: 2, display: "flex", alignItems: "center", gap: 20 }}>
        <span style={{ width: 22, height: 22, borderRadius: 999, background: "#FFF", opacity: frame % 20 < 11 ? 1 : 0.15 }} />
        SON DAKİKA
      </div>
      <div style={{ height: 320, background: `repeating-linear-gradient(135deg, ${hexAlpha("#C8102E", 0.16)} 0 26px, transparent 26px 52px)` }} />
      <div style={{ padding: "34px 36px", flex: 1 }}>
        {head ? <div style={{ ...rise(pop(head.age)), fontFamily: displayFont, fontSize: 54, lineHeight: 1.18, fontWeight: 800, color: ui.text.primary }}>{head.line.text}</div> : null}
        {rest.map(({ line, age }) => (
          <div key={line.id} style={{ ...rise(pop(age)), marginTop: 28, fontSize: 32, lineHeight: 1.45, color: ui.text.secondary }}>{line.text}</div>
        ))}
      </div>
      <div style={{ background: "#111318", color: "#FFF", padding: "26px 0 44px", whiteSpace: "nowrap", overflow: "hidden", fontSize: 30, fontWeight: 700 }}>
        <div style={{ transform: `translateX(${W - ((frame * 7) % (W + ticker.length * 17))}px)` }}>{ticker}</div>
      </div>
    </div>
  );
};

const NotesApp: React.FC<ViewProps> = ({ scene, items, frame }) => {
  const { ui } = useThemePreset();
  return (
    <div style={{ padding: "90px 44px", height: "100%" }}>
      <div style={{ fontSize: 28, color: "#D89B12", fontWeight: 600 }}>‹ Notlar</div>
      <div style={{ marginTop: 36, fontSize: 60, fontWeight: 800, color: ui.text.primary }}>{scene.contactName}</div>
      {scene.contactStatus ? <div style={{ marginTop: 10, fontSize: 24, color: ui.text.muted }}>{scene.contactStatus}</div> : null}
      <div style={{ marginTop: 40 }}>
        {items.map(({ line, age }, i) => {
          const typed = line.text.slice(0, Math.floor(age * 1.4));
          return (
            <div key={line.id} style={{ fontSize: 38, lineHeight: 1.5, color: ui.text.primary, borderBottom: `2px solid ${hexAlpha("#D89B12", 0.25)}`, padding: "16px 0" }}>
              {typed}
              {i === items.length - 1 && frame % 18 < 10 ? <span style={{ color: "#D89B12" }}>|</span> : null}
            </div>
          );
        })}
      </div>
    </div>
  );
};

const Lockscreen: React.FC<ViewProps> = ({ scene, items, pop }) => {
  const { ui } = useThemePreset();
  return (
    <div style={{ height: "100%", padding: "110px 32px", textAlign: "center", background: `radial-gradient(700px 600px at 50% 20%, ${hexAlpha(ui.accent.violet, 0.36)}, transparent)` }}>
      <div style={{ fontSize: 30, color: ui.text.secondary }}>{scene.contactStatus ?? "Kilitli"}</div>
      <div style={{ fontSize: 176, fontWeight: 200, letterSpacing: -5, color: ui.text.primary, lineHeight: 1.1 }}>{scene.clock ?? "07:00"}</div>
      <div style={{ marginTop: 70, display: "flex", flexDirection: "column-reverse", gap: 20 }}>
        {items.map(({ line, age }) => (
          <div key={line.id} style={{ ...rise(pop(age)), textAlign: "left", borderRadius: 30, padding: "24px 28px", background: ui.glass.fill, border: ui.glass.border, boxShadow: ui.shadow.card }}>
            <div style={{ fontSize: 22, letterSpacing: 2, textTransform: "uppercase", color: ui.text.muted }}>{scene.contactName}</div>
            <div style={{ marginTop: 8, fontSize: 32, fontWeight: 600, color: ui.text.primary }}>{line.text}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

const VIEWS = {
  incoming_call: IncomingCall,
  bank_app: BankApp,
  news_breaking: NewsBreaking,
  notes_app: NotesApp,
  lockscreen: Lockscreen,
} as const;

/** Sohbet dışındaki telefon ekranları; ortak cihaz gövdesi içinde çizilir. */
export const PhoneScreen: React.FC<Props> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const preset = useThemePreset();
  const { ui } = preset;
  const pop = usePop();
  const portrait = height > width;
  const scale = portrait ? Math.min(width * 0.84 / W, height * 0.68 / H) : (height * 0.78) / H;

  const items = scene.lines
    .filter((line) => line.bubble !== false)
    .map((line) => ({ line, age: frame - requireLineTiming(line).startFrame }))
    .filter((item) => item.age >= 0);

  const View = VIEWS[scene.uiStyle === "chat" ? "lockscreen" : scene.uiStyle];

  return (
    <Backdrop glow={ui.accent.violet}>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", paddingBottom: portrait ? 240 : 100 }}>
        <div style={{ width: W, height: H, flexShrink: 0, transform: `scale(${scale * (0.96 + 0.04 * pop(frame))})`, margin: `${(H * (scale - 1)) / 2}px 0`, borderRadius: 82, padding: 14, background: preset.dark ? "#050608" : "#1C1F26", boxShadow: ui.shadow.lift }}>
          <div style={{ position: "relative", width: "100%", height: "100%", borderRadius: 70, overflow: "hidden", background: ui.bg.raise, fontFamily: ui.font.sans }}>
            <View scene={scene} items={items} frame={frame} pop={pop} />
            <div style={{ position: "absolute", top: 20, left: "50%", marginLeft: -90, width: 180, height: 40, borderRadius: 999, background: "#050608" }} />
          </div>
        </div>
      </AbsoluteFill>
    </Backdrop>
  );
};

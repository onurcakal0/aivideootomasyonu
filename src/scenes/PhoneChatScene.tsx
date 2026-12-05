import React from "react";
import {
  AbsoluteFill,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import type {
  Episode,
  Line,
  PhoneChatScene as PhoneChatSceneType,
} from "../types/episode";
import { findSpeaker, requireLineTiming } from "../types/episode";
import { Backdrop } from "../components/Backdrop";
import { GlassPanel } from "../components/GlassPanel";
import { ChatBubble, TypingBubble } from "../components/ChatBubble";
import { hexAlpha } from "../theme";
import { ThemeProvider, useThemePreset } from "../themes/ThemeContext";
import { uiToneColor } from "../themes/themePresets";
import { PhoneScreen } from "./phone/PhoneScreens";

type Props = { scene: PhoneChatSceneType; episode: Episode };

const sideOf = (line: Line, scene: PhoneChatSceneType): "left" | "right" => {
  if (line.side) return line.side;
  return line.speaker === scene.mySpeaker ? "right" : "left";
};

/** Phone status bar / desktop window chrome. */
const Chrome: React.FC<{
  device: PhoneChatSceneType["device"];
  contactName: string;
  contactStatus?: string;
  appName?: string;
}> = ({ device, contactName, contactStatus, appName }) => {
  const preset = useThemePreset();
  const theme = preset.ui;

  return (
  <div
    style={{
      padding: device === "phone" ? "30px 32px 24px" : "22px 30px",
      borderBottom: `1px solid ${hexAlpha(preset.ink, 0.07)}`,
      display: "flex",
      alignItems: "center",
      gap: 20,
      flexShrink: 0,
    }}
  >
    {device === "desktop" ? (
      <div style={{ display: "flex", gap: 10, marginRight: 10 }}>
        {[theme.accent.coral, theme.accent.orange, theme.accent.green].map(
          (c) => (
            <div
              key={c}
              style={{
                width: 14,
                height: 14,
                borderRadius: 999,
                background: c,
                opacity: 0.8,
              }}
            />
          ),
        )}
      </div>
    ) : null}

    <div
      style={{
        width: 62,
        height: 62,
        borderRadius: 999,
        background: hexAlpha(theme.accent.violet, 0.22),
        border: `1px solid ${hexAlpha(theme.accent.violet, 0.4)}`,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: theme.font.sans,
        fontSize: 26,
        fontWeight: 700,
        color: theme.text.primary,
        flexShrink: 0,
      }}
    >
      {contactName.slice(0, 2).toUpperCase()}
    </div>

    <div style={{ flex: 1, minWidth: 0 }}>
      <div
        style={{
          fontFamily: theme.font.sans,
          fontSize: 30,
          fontWeight: 700,
          color: theme.text.primary,
        }}
      >
        {contactName}
      </div>
      {contactStatus ? (
        <div
          style={{
            marginTop: 4,
            fontFamily: theme.font.mono,
            fontSize: 20,
            color: theme.accent.green,
          }}
        >
          {contactStatus}
        </div>
      ) : null}
    </div>

    {appName ? (
      <div
        style={{
          fontFamily: theme.font.mono,
          fontSize: 20,
          letterSpacing: 2,
          textTransform: "uppercase",
          color: theme.text.muted,
        }}
      >
        {appName}
      </div>
    ) : null}
  </div>
  );
};

/**
 * Dark-mode messaging UI. Bubbles drop in one by one, a typing indicator
 * runs ahead of each incoming message, and the stack scrolls itself.
 */
const ChatScreen: React.FC<Props> = ({ scene, episode }) => {
  const preset = useThemePreset();
  const theme = preset.ui;
  const ink = (a: number) => hexAlpha(preset.ink, a);
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();

  // 9:16'da cihaz kareyi doldurmalı: yatay için çizilen ölçüler dikeyde
  // kaybolur, bu yüzden tüm paneli tek bir ölçekle büyütüyoruz.
  const portrait = height > width;
  const uiScale = portrait ? 1.46 : 1;

  const isPhone = scene.device === "phone";
  const frameWidth = isPhone ? 680 : 1340;
  const frameHeight = isPhone ? 760 : 660;

  const shellIn = spring({
    frame,
    fps,
    config: { damping: 200, stiffness: 150, mass: 0.9 },
  });

  // narration (bubble: false) is heard and subtitled but never drawn as a message
  const messageLines = scene.lines.filter((line) => line.bubble !== false);

  const visible = messageLines.filter((line) => {
    const { startFrame } = requireLineTiming(line);
    return frame >= startFrame;
  });

  // typing indicator for the next unrevealed message
  const next = messageLines[visible.length];
  let typing: { side: "left" | "right" } | null = null;
  if (next) {
    const { startFrame } = requireLineTiming(next);
    const typingFrames = next.typingFrames ?? 18;
    if (frame >= startFrame - typingFrames) {
      typing = { side: sideOf(next, scene) };
    }
  }

  // keep the newest message in view
  const rowCount = visible.length + (typing ? 1 : 0);
  const scrollShift = Math.max(0, rowCount - (isPhone ? 4 : 3)) * 118;

  return (
    <Backdrop glow={theme.accent.violet}>
      <AbsoluteFill
        style={{
          justifyContent: "center",
          alignItems: "center",
          // leave the lower third clear for the subtitle track
          paddingBottom: portrait ? 330 : 170,
        }}
      >
        <div style={{ position: "relative", transform: `scale(${uiScale})` }}>
        {/* unread badge, anchored to the device corner */}
        <div
          style={{
            position: "absolute",
            // dikeyde cihaz büyütüldüğü için rozet kareden taşmasın
            top: portrait ? 16 : -26,
            right: portrait ? 18 : -30,
            zIndex: 2,
            padding: "10px 22px",
            borderRadius: theme.radius.pill,
            background: preset.id === "noir_dark" ? "rgba(14,14,16,0.95)" : theme.bg.raise,
            border: `1px solid ${hexAlpha(theme.accent.coral, 0.45)}`,
            color: uiToneColor(theme, "accent"),
            fontFamily: theme.font.mono,
            fontSize: 24,
            fontWeight: 700,
            boxShadow: `0 0 34px ${hexAlpha(theme.accent.coral, 0.35)}`,
            opacity: visible.length > 0 ? 1 : 0,
          }}
        >
          {visible.length} yeni mesaj
        </div>
        <GlassPanel
          radius={isPhone ? 54 : theme.radius.lg}
          style={{
            width: frameWidth,
            height: frameHeight,
            display: "flex",
            flexDirection: "column",
            opacity: shellIn,
            transform: `translateY(${(1 - shellIn) * 40}px) scale(${
              0.97 + shellIn * 0.03
            })`,
            boxShadow: theme.shadow.lift,
          }}
        >
          {isPhone ? (
            <div
              style={{
                position: "absolute",
                top: 16,
                left: "50%",
                transform: "translateX(-50%)",
                width: 150,
                height: 10,
                borderRadius: 999,
                background: ink(0.12),
              }}
            />
          ) : null}

          <Chrome
            device={scene.device}
            contactName={scene.contactName}
            contactStatus={scene.contactStatus}
            appName={scene.appName}
          />

          <div
            style={{
              flex: 1,
              padding: "30px 30px 36px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "flex-end",
              gap: 20,
              overflow: "hidden",
            }}
          >
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 20,
                transform: `translateY(${-scrollShift}px)`,
              }}
            >
              <div
                style={{
                  alignSelf: "center",
                  padding: "8px 20px",
                  borderRadius: theme.radius.pill,
                  background: ink(0.04),
                  fontFamily: theme.font.mono,
                  fontSize: 20,
                  letterSpacing: 2,
                  color: theme.text.muted,
                }}
              >
                BUGÜN
              </div>
              {visible.map((line, i) => {
                const { startFrame } = requireLineTiming(line);
                const speaker = findSpeaker(episode, line.speaker);
                return (
                  <ChatBubble
                    key={line.id}
                    text={line.text}
                    side={sideOf(line, scene)}
                    tone={speaker?.tone ?? "neutral"}
                    localFrame={frame - startFrame}
                    dimmed={i < visible.length - 2}
                  />
                );
              })}
              {typing ? (
                <TypingBubble side={typing.side} frame={frame} />
              ) : null}
            </div>
          </div>

          {/* composer */}
          <div
            style={{
              padding: "20px 30px 30px",
              borderTop: `1px solid ${ink(0.06)}`,
              display: "flex",
              alignItems: "center",
              gap: 16,
              flexShrink: 0,
            }}
          >
            <div
              style={{
                flex: 1,
                height: 56,
                borderRadius: theme.radius.pill,
                background: ink(0.05),
                border: `1px solid ${ink(0.08)}`,
                display: "flex",
                alignItems: "center",
                padding: "0 24px",
                fontFamily: theme.font.sans,
                fontSize: 24,
                color: theme.text.muted,
              }}
            >
              Mesaj yaz…
            </div>
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: 999,
                background: hexAlpha(theme.accent.violet, 0.9),
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#fff",
                fontSize: 26,
              }}
            >
              ➤
            </div>
          </div>
        </GlassPanel>
        </div>
      </AbsoluteFill>
    </Backdrop>
  );
};

/**
 * Telefon sahnesi. `uiStyle` hangi ekranın çizileceğini, `appearance` ise
 * cihazın açık mı koyu mu görüneceğini seçer.
 */
export const PhoneChatScene: React.FC<Props> = ({ scene, episode }) => {
  const preset = useThemePreset();
  const themeId =
    scene.appearance === "light" && preset.dark
      ? "daylight_clean"
      : scene.appearance === "dark" && !preset.dark
        ? "noir_dark"
        : preset.id;
  const Screen = scene.uiStyle === "chat" ? ChatScreen : PhoneScreen;

  return (
    <ThemeProvider id={themeId}>
      <Screen scene={scene} episode={episode} />
    </ThemeProvider>
  );
};

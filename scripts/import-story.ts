/**
 * import-story.ts — senaryo şemasından motor şemasına dönüştürücü.
 *
 *   npm run story:import [-- --in data/story.json --out data/episode.json]
 *
 * Senaryo şeması (`data/story.json`) bir LLM'in yazması kolay, düz bir
 * formattır: meta + speakers sözlüğü + visualData. Motor şeması
 * (`data/episode.json`) ise strict, discriminated-union bir yapıdır.
 * Bu script birincisini ikincisine çevirir; böylece senaryo prompt'u
 * değişmeden kalırken motor kendi tip güvenliğini korur.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";

import { episodeSchema, type Episode, type Line } from "../src/types/episode";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const argValue = (name: string, fallback: string): string => {
  const i = process.argv.indexOf(`--${name}`);
  const value = i >= 0 ? process.argv[i + 1] : undefined;
  return value ?? fallback;
};

const IN = path.resolve(ROOT, argValue("in", "data/story.json"));
const OUT = path.resolve(ROOT, argValue("out", "data/episode.json"));

/* ------------------------------------------------------------------ *
 * Senaryo şeması
 * ------------------------------------------------------------------ */

const storySceneTypes = [
  "ChapterCard",
  "VectorCharacterScene",
  "PhoneChatScene",
  "SplitCallScene",
  "DataReportScene",
] as const;

const storySchema = z.object({
  meta: z.object({
    title: z.string(),
    fps: z.number().int().positive().default(30),
    counterLabel: z.string(),
  }),
  speakers: z.record(
    z.string(),
    z.object({
      voiceId: z.string(),
      role: z.string(),
      /** Opsiyonel: motor tonunu elle ez. */
      tone: z
        .enum(["neutral", "accent", "ai", "positive", "warning"])
        .optional(),
    }),
  ),
  scenes: z
    .array(
      z.object({
        id: z.string(),
        chapter: z.string().optional(),
        sceneType: z.enum(storySceneTypes),
        sfx: z
          .enum([
            "none",
            "notification",
            "counter_up",
            "typing",
            "glitch",
            "door_bell",
          ])
          .default("none"),
        counterValue: z.number().optional(),
        visualData: z
          .object({
            headline: z.string().optional(),
            subhead: z.string().optional(),
            mood: z
              .enum(["calm", "tense", "absurd", "emotional"])
              .default("calm"),
            messages: z
              .array(
                z.object({
                  sender: z.enum(["other", "me"]),
                  text: z.string(),
                  time: z.string().optional(),
                }),
              )
              .default([]),
            stats: z
              .array(
                z.object({
                  label: z.string(),
                  value: z.string(),
                  progress: z.number().min(0).max(100).optional(),
                }),
              )
              .default([]),
            bullets: z.array(z.string()).default([]),
            characterAction: z
              .enum(["idle", "typing", "shocked", "sleeping", "talking"])
              .default("idle"),
          })
          .default({
            mood: "calm",
            messages: [],
            stats: [],
            bullets: [],
            characterAction: "idle",
          }),
        lines: z
          .array(
            z.object({
              id: z.string(),
              speaker: z.string(),
              text: z.string(),
            }),
          )
          .default([]),
      }),
    )
    .min(1),
});

type Story = z.infer<typeof storySchema>;
type StoryScene = Story["scenes"][number];
type Mood = StoryScene["visualData"]["mood"];

/* ------------------------------------------------------------------ *
 * Eşlemeler
 * ------------------------------------------------------------------ */

const SFX_FILES: Record<StoryScene["sfx"], string | undefined> = {
  none: undefined,
  notification: "notify.wav",
  counter_up: "counter-pop.wav",
  typing: "typing.wav",
  glitch: "glitch.wav",
  door_bell: "door-bell.wav",
};

/** Konuşmacı anahtarından varsayılan ton. */
const DEFAULT_TONES: Record<string, "neutral" | "accent" | "ai"> = {
  narrator: "neutral",
  protagonist: "accent",
  side_char: "ai",
};

const MOOD_TONE: Record<Mood, "accent" | "warning" | "ai" | "positive"> = {
  calm: "ai",
  tense: "warning",
  absurd: "accent",
  emotional: "positive",
};

const MOOD_ENVIRONMENT: Record<Mood, "room" | "office" | "night" | "void"> = {
  calm: "room",
  tense: "office",
  absurd: "office",
  emotional: "night",
};

const ACTION_MOOD: Record<
  StoryScene["visualData"]["characterAction"],
  "neutral" | "happy" | "tense" | "tired"
> = {
  idle: "neutral",
  typing: "neutral",
  shocked: "tense",
  sleeping: "tired",
  talking: "happy",
};

/* ------------------------------------------------------------------ *
 * Dönüştürme
 * ------------------------------------------------------------------ */

const toLine = (
  raw: { id: string; speaker: string; text: string },
  extra: Partial<Line> = {},
): Line => ({ ...raw, ...extra });

const convert = (story: Story): Episode => {
  const speakerIds = Object.keys(story.speakers);
  const protagonist = speakerIds.includes("protagonist")
    ? "protagonist"
    : (speakerIds[0] as string);
  const sideChar = speakerIds.includes("side_char")
    ? "side_char"
    : (speakerIds[speakerIds.length - 1] as string);

  const speakers = speakerIds.map((id) => {
    const entry = story.speakers[id];
    if (!entry) throw new Error(`Konuşmacı okunamadı: ${id}`);
    return {
      id,
      name: entry.role,
      voiceId: entry.voiceId,
      tone: entry.tone ?? DEFAULT_TONES[id] ?? "neutral",
    };
  });

  const hudEvents: Episode["hud"]["events"] = [];
  let lastCounter: number | undefined;
  let firstCounter = 0;
  let seenCounter = false;

  const scenes = story.scenes.map((scene, sceneIndex) => {
    const v = scene.visualData;
    const sfxFile = SFX_FILES[scene.sfx];

    /* ---- replikler ---- */
    let lines: Line[];

    if (scene.sceneType === "PhoneChatScene" && v.messages.length > 0) {
      // sohbet balonları mesajlardan; scene.lines varsa anlatıcı sesi olur
      const narration = scene.lines.map((l) =>
        toLine(l, { bubble: false, subtitle: true }),
      );
      const bubbles = v.messages.map((message, i) =>
        toLine(
          {
            id: `${scene.id}_msg_${String(i + 1).padStart(2, "0")}`,
            speaker: message.sender === "me" ? protagonist : sideChar,
            text: message.text,
          },
          {
            side: message.sender === "me" ? "right" : "left",
            typingFrames: message.sender === "me" ? 14 : 20,
            sfx: message.sender === "other" ? "notify.wav" : undefined,
          },
        ),
      );
      lines = [...narration, ...bubbles];
    } else {
      lines = scene.lines.map((l) => toLine(l));
    }

    // sahne sfx'i ilk repliğe iliştirilir
    const head = lines[0];
    if (sfxFile && head && !head.sfx) head.sfx = sfxFile;

    /* ---- sayaç ---- */
    if (scene.counterValue !== undefined) {
      if (!seenCounter) {
        firstCounter = scene.counterValue;
        seenCounter = true;
      } else if (scene.counterValue !== lastCounter) {
        const anchor = lines[0];
        if (anchor) {
          hudEvents.push({
            afterLine: anchor.id,
            value: scene.counterValue,
            tone:
              lastCounter !== undefined && scene.counterValue < lastCounter
                ? "warning"
                : "positive",
            note:
              lastCounter !== undefined
                ? `${scene.counterValue - lastCounter > 0 ? "+" : ""}${
                    scene.counterValue - lastCounter
                  }`
                : undefined,
            sfx: "counter-pop.wav",
          });
        }
      }
      lastCounter = scene.counterValue;
    }

    /* ---- ortak alanlar ---- */
    const base = {
      id: scene.id,
      lines,
      ...(scene.chapter ? { dayLabel: scene.chapter } : {}),
    };

    switch (scene.sceneType) {
      case "ChapterCard":
        return {
          ...base,
          sceneType: "ChapterCard" as const,
          kicker: scene.chapter,
          title: v.headline ?? story.meta.title,
          subtitle: v.subhead,
          tone: MOOD_TONE[v.mood],
          hideHud: true,
          minDurationInFrames: 90,
        };

      case "VectorCharacterScene":
        return {
          ...base,
          sceneType: "VectorCharacterScene" as const,
          environment: MOOD_ENVIRONMENT[v.mood],
          caption: v.headline,
          monitorText: v.bullets.length > 0 ? v.bullets.join("\n") : undefined,
          characters: [
            {
              name: story.speakers[protagonist]?.role ?? "Karakter",
              skin: "#E8C4A2",
              hair: "#1F2937",
              shirt: "#8B5CF6",
              accent: "#FF5A5F",
              mood: ACTION_MOOD[v.characterAction],
              glasses: true,
              offsetX: 0,
              scale: 1,
            },
          ],
          speakerMap: { [protagonist]: 0 },
        };

      case "PhoneChatScene":
        return {
          ...base,
          sceneType: "PhoneChatScene" as const,
          device: "phone" as const,
          contactName: v.headline ?? story.speakers[sideChar]?.role ?? "Sohbet",
          contactStatus: v.subhead ?? "çevrimiçi",
          appName: "mesajlar",
          mySpeaker: protagonist,
        };

      case "SplitCallScene":
        return {
          ...base,
          sceneType: "SplitCallScene" as const,
          title: v.headline,
          meetingCode: v.subhead,
          panels: [
            {
              speaker: protagonist,
              label: story.speakers[protagonist]?.role,
              camera: "on" as const,
              character: {
                skin: "#E8C4A2",
                hair: "#1F2937",
                shirt: "#8B5CF6",
                accent: "#FF5A5F",
                mood: ACTION_MOOD[v.characterAction],
                glasses: true,
                offsetX: 0,
                scale: 1,
              },
            },
            {
              speaker: sideChar,
              label: story.speakers[sideChar]?.role,
              camera: "off" as const,
              badge: "ses",
            },
          ] as const,
        };

      case "DataReportScene": {
        const withProgress = v.stats.find((s) => s.progress !== undefined);
        return {
          ...base,
          sceneType: "DataReportScene" as const,
          title: v.headline ?? `Rapor ${sceneIndex + 1}`,
          subtitle: v.subhead,
          stats: v.stats
            .filter((s) => s.progress === undefined)
            .map((s, i) => ({
              label: s.label,
              value: s.value,
              tone: (["accent", "warning", "positive"] as const)[i % 3],
            })),
          progress: withProgress
            ? {
                label: withProgress.label,
                percent: withProgress.progress as number,
                tone: "positive" as const,
              }
            : undefined,
          bullets: v.bullets,
        };
      }
    }
  });

  return episodeSchema.parse({
    title: story.meta.title,
    slug: story.meta.title
      .toLowerCase()
      .replace(/[^a-z0-9ğüşıöç]+/gi, "-")
      .replace(/^-|-$/g, ""),
    fps: story.meta.fps,
    width: 1920,
    height: 1080,
    voiceModelId: "eleven_multilingual_v2",
    speakers,
    hud: {
      enabled: true,
      counter: {
        label: story.meta.counterLabel,
        initialValue: firstCounter,
        tone: "accent",
      },
      events: hudEvents,
    },
    subtitles: { enabled: true, maxCharsPerChunk: 72 },
    scenes,
  });
};

/* ------------------------------------------------------------------ *
 * Main
 * ------------------------------------------------------------------ */

const main = () => {
  if (!fs.existsSync(IN)) {
    throw new Error(`Senaryo bulunamadı: ${path.relative(ROOT, IN)}`);
  }
  const story = storySchema.parse(
    JSON.parse(fs.readFileSync(IN, "utf8")) as unknown,
  );
  const episode = convert(story);
  fs.writeFileSync(OUT, `${JSON.stringify(episode, null, 2)}\n`);

  const lineCount = episode.scenes.reduce((a, s) => a + s.lines.length, 0);
  console.log(
    [
      "",
      `✓ ${path.relative(ROOT, IN)} → ${path.relative(ROOT, OUT)}`,
      `  ${episode.scenes.length} sahne · ${lineCount} replik · ${episode.hud.events.length} sayaç olayı`,
      `  sonraki adım: npm run audio:mock`,
      "",
    ].join("\n"),
  );
};

try {
  main();
} catch (error: unknown) {
  console.error(
    `\n✗ import-story başarısız: ${
      error instanceof Error ? error.message : String(error)
    }\n`,
  );
  process.exit(1);
}

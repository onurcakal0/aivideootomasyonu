/**
 * scripts/import-reel.ts
 *
 * SAPMA dikey seri (9:16 Reels/Shorts) senaryo şemasını motorun
 * `episode.json` şemasına çevirir.
 *
 *   npm run reel:import -- data/sapma.story.json data/sapma.json
 *
 * Senaryo şeması `data/episode.json`dan daha düz: `meta` + `storyMemory` +
 * sahne başına `beat` / `visualData`. Bu dosya ikisi arasındaki tek köprü;
 * motorun şeması hiç bilmez bu formatı.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { episodeSchema, themeIdSchema, youtubeSchema, type Episode } from "../src/types/episode";
import {
  V2_LOCATIONS,
  checkVariety,
  expandShot,
  normalizeStory,
  storyCharacterSchema,
} from "./story-v2";
import { DEFAULT_NARRATOR_VOICE, DEFAULT_SYSTEM_VOICE, TURKISH_VOICES } from "./voices";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/* ------------------------------------------------------------------ *
 * Senaryo şeması
 * ------------------------------------------------------------------ */

const reelSchema = z.object({
  meta: z.object({
    seriesName: z.string(),
    episodeNumber: z.number().int().positive(),
    title: z.string(),
    format: z.enum(["9:16", "16:9"]).default("9:16"),
    fps: z.number().int().positive().default(30),
    /** Verilirse senaryo V2 sayılır ve çeşitlilik kuralları uygulanır. */
    theme: themeIdSchema.optional(),
    /** Verilirse çift sayaç: `counterValue` + canlı `timeLeft`. */
    secondaryCounterLabel: z.string().optional(),
    /** Sayaçsız hikâyelerde boş bırakılır. */
    counterLabel: z.string().optional(),
    /** Sahne arası boşluk çarpanı; süre sınırını aşan bölümler için < 1. */
    pacingScale: z.number().min(0).max(1).default(1),
    /**
     * Sayacın hangi yönü kötüye gidiş: SAPMA artarken kötüleşir,
     * GÖRÜNÜRLÜK düşerken. HUD olaylarının rengi buna göre seçilir.
     */
    counterWorseWhen: z.enum(["increases", "decreases"]).default("increases"),
  }),
  storyMemory: z.unknown().optional(),
  youtube: youtubeSchema.optional(),
  /** V2 karakter kadrosu. */
  characters: z.array(storyCharacterSchema).default([]),
  scenes: z
    .array(
      z.object({
        id: z.string(),
        beat: z.enum([
          "hook_0_3s",
          "bridge_3_8s",
          "escalation",
          "twist",
          "cliffhanger",
        ]),
        chapter: z.string().optional(),
        theme: themeIdSchema.optional(),
        sceneType: z.enum([
          "CinematicLocationScene",
          "PhoneChatScene",
          "DataReportScene",
          "ComicGridScene",
          "ArtifactFocusScene",
          "SplitContrastScene",
          "CctvMonitorScene",
          "MapTrackerScene",
          "PureStoryScene",
        ]),
        sfx: z
          .enum([
            "notification",
            "glitch",
            "counter_up",
            "counter_down",
            "rain_ambience",
            "train_door",
            "automatic_door",
            "phone_hangup",
            "city_ambience",
            "heartbeat",
            "cash_register",
            "card_declined",
            "paper_rustle",
            "casino_ambience",
            "slot_machine",
            "chips_stacking",
            "none",
          ])
          .default("none"),
        counterValue: z.string().optional(),
        counterStatus: z.enum(["neutral", "green", "red"]).optional(),
        timeLeft: z.string().optional(),
        panicLevel: z.number().optional(),
        // yeni şablonların alanları olduğu gibi geçer; motor şeması doğrular
        visualData: z.looseObject({
          location: z
            .enum(Object.keys(V2_LOCATIONS) as [keyof typeof V2_LOCATIONS])
            .optional(),
          variant: z.string().optional(),
          timeOfDay: z.enum(["morning", "day", "sunset", "night"]).default("night"),
          atmosphere: z
            .enum(["none", "rain", "snow", "dust_motes", "city_fog", "screen_glow", "neon_glow"])
            .default("none"),
          cameraMove: z
            .enum([
              "static",
              "slow_zoom_in",
              "slow_zoom_out",
              "pan_left",
              "pan_right",
              "dramatic_push",
            ])
            .default("slow_zoom_in"),
          characterPose: z
            .enum([
              "standing",
              "walking",
              "sitting_desk",
              "sitting_bed",
              "sleeping",
              "holding_phone",
              "shocked",
            ])
            .default("standing"),
          headline: z.string().optional(),
          /** Serinin imza efekti: figürün görünürlüğü. */
          characterOpacity: z.number().min(0).max(1).optional(),
          floatingUi: z
            .object({
              type: z.enum([
                "notification",
                "alert_box",
                "thought",
                "phone",
                "stat",
                "none",
              ]),
              title: z.string().optional(),
              body: z.string(),
            })
            .optional(),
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
            .array(z.object({ label: z.string(), value: z.string() }))
            .default([]),
          bullets: z.array(z.string()).default([]),
        }),
        lines: z
          .array(
            z.object({
              id: z.string(),
              speaker: z.string(),
              stylePrompt: z.string().optional(),
              text: z.string(),
            }),
          )
          .min(1),
      }),
    )
    .min(1),
});

type Reel = z.infer<typeof reelSchema>;
type ReelScene = Reel["scenes"][number];

/* ------------------------------------------------------------------ *
 * Eşlemeler
 * ------------------------------------------------------------------ */

const SFX_FILES: Record<ReelScene["sfx"], string | undefined> = {
  notification: "notify.wav",
  glitch: "glitch.wav",
  counter_up: "counter-pop.wav",
  counter_down: "counter-down.wav",
  rain_ambience: "rain.wav",
  train_door: "train-door.wav",
  automatic_door: "automatic-door.wav",
  phone_hangup: "phone-hangup.wav",
  city_ambience: "city-ambience.wav",
  heartbeat: "heartbeat.wav",
  cash_register: "cash-register.wav",
  card_declined: "card-declined.wav",
  paper_rustle: "paper-rustle.wav",
  casino_ambience: "casino-ambience.wav",
  slot_machine: "slot-machine.wav",
  chips_stacking: "chips-stacking.wav",
  none: undefined,
};

/**
 * Reels tempo bütçesi: her sahnenin önünde/arkasında bırakılan boşluk 58
 * saniyeyi aşmamak için yatay bölümlerden belirgin şekilde kısa.
 */
const PACING: Record<ReelScene["beat"], { leadIn: number; breath: number }> = {
  hook_0_3s: { leadIn: 4, breath: 4 },
  bridge_3_8s: { leadIn: 6, breath: 5 },
  escalation: { leadIn: 6, breath: 6 },
  twist: { leadIn: 8, breath: 7 },
  cliffhanger: { leadIn: 8, breath: 14 },
};

/** "%41" → { prefix: "%", value: 41 } */
const parseCounter = (raw: string): { prefix: string; value: number } => {
  const match = /(-?\d+(?:[.,]\d+)?)/.exec(raw);
  if (!match || match[1] === undefined) {
    throw new Error(`Sayaç değeri okunamadı: "${raw}"`);
  }
  const value = Number(match[1].replace(",", "."));
  return { prefix: raw.slice(0, match.index), value };
};

/* ------------------------------------------------------------------ *
 * Dönüştürme
 * ------------------------------------------------------------------ */

/** Senaryoda gerçekten yazılmış görsel alanlar (zod varsayılanları hariç). */
const rawVisual = new Map<string, Record<string, unknown>>();

const convert = (reel: Reel): Episode => {
  const portrait = reel.meta.format === "9:16";

  const hudEvents: NonNullable<Episode["hud"]["events"]> = [];
  let counterPrefix = "";
  let firstCounter = 0;
  let lastCounter: number | undefined;

  const scenes = reel.scenes.map((scene) => {
    const v = scene.visualData;
    const sfxFile = SFX_FILES[scene.sfx];
    const gap = (frames: number) => Math.round(frames * reel.meta.pacingScale);
    const pacing = {
      leadIn: gap(PACING[scene.beat].leadIn),
      breath: gap(PACING[scene.beat].breath),
    };

    /* ---- replikler ---- */
    const narration = scene.lines.map((l) => ({
      id: l.id,
      speaker: l.speaker,
      text: l.text,
      // v3'te oyunculuk yönergesi olarak seslendirmeye geçer
      ...(l.stylePrompt ? { stylePrompt: l.stylePrompt } : {}),
      padAfterFrames: gap(3),
      ...(scene.sceneType === "PhoneChatScene" ? { bubble: false } : {}),
    }));

    const bubbles =
      scene.sceneType === "PhoneChatScene"
        ? v.messages.map((m, i) => ({
            id: `${scene.id}_msg_${String(i + 1).padStart(2, "0")}`,
            speaker: l0Speaker(scene),
            text: m.text,
            side: (m.sender === "me" ? "right" : "left") as "right" | "left",
            silent: true,
            subtitle: false,
            typingFrames: m.sender === "me" ? 10 : 12,
            ...(m.sender === "other" ? { sfx: "notify.wav" } : {}),
          }))
        : [];

    // balonlar önce: replik duyulurken sohbet ekranda dolu durur
    const lines = [...bubbles, ...narration];
    const head = lines[0];
    if (sfxFile && head && !("sfx" in head && head.sfx)) {
      (head as { sfx?: string }).sfx = sfxFile;
    }

    /* ---- sayaç ---- */
    const dual = reel.meta.secondaryCounterLabel !== undefined;
    if (!dual && scene.counterValue !== undefined) {
      const { prefix, value } = parseCounter(scene.counterValue);
      if (lastCounter === undefined) {
        counterPrefix = prefix;
        firstCounter = value;
      } else if (value !== lastCounter) {
        const anchor = lines[0];
        if (anchor) {
          const delta = value - lastCounter;
          const worse =
            reel.meta.counterWorseWhen === "decreases" ? delta < 0 : delta > 0;
          hudEvents.push({
            afterLine: anchor.id,
            value,
            tone: worse ? "warning" : "positive",
            note: `${delta > 0 ? "+" : ""}${delta}`,
            sfx: worse ? "counter-down.wav" : "counter-pop.wav",
          });
        }
      }
      lastCounter = value;
    }

    /* ---- ortak alanlar ---- */
    const base = {
      id: scene.id,
      lines,
      leadInFrames: pacing.leadIn,
      breathFrames: pacing.breath,
      ...(scene.chapter ? { dayLabel: scene.chapter } : {}),
      ...(scene.theme ? { theme: scene.theme } : {}),
      ...(dual && scene.counterValue ? { counterValue: scene.counterValue } : {}),
      ...(scene.counterStatus ? { counterStatus: scene.counterStatus } : {}),
      ...(scene.timeLeft ? { timeLeft: scene.timeLeft } : {}),
      ...(scene.panicLevel !== undefined ? { panicLevel: scene.panicLevel } : {}),
    };

    // V2: kadro referanslarını ve mekân adlarını motor biçimine aç
    const extra = expandShot(v, reel.characters) as Record<string, unknown>;
    const pick = (...keys: string[]) =>
      Object.fromEntries(keys.filter((k) => extra[k] !== undefined).map((k) => [k, extra[k]]));

    const floatingUi =
      v.floatingUi && v.floatingUi.type !== "none"
      ? [
          {
            // alert_box da bir bildirim kartı; farkı tonunda
            kind:
              v.floatingUi.type === "stat"
                ? ("stat" as const)
                : v.floatingUi.type === "thought"
                  ? ("thought" as const)
                  : v.floatingUi.type === "phone"
                    ? ("phone" as const)
                    : ("notification" as const),
            ...(v.floatingUi.title ? { title: v.floatingUi.title } : {}),
            // dikey V2: tutar etiketi kareden taşmasın
            ...(reel.meta.theme && v.floatingUi.type === "stat" ? { x: 50, y: 17 } : {}),
            text: v.floatingUi.body,
            tone:
              v.floatingUi.type === "alert_box"
                ? ("warning" as const)
                : ("accent" as const),
            ...(lines[0] ? { afterLine: lines[0].id } : {}),
          },
        ]
      : undefined;

    const world = {
      ...(v.location ? { location: V2_LOCATIONS[v.location] } : {}),
      ...(v.variant ? { locationVariant: v.variant } : {}),
      timeOfDay: v.timeOfDay,
      atmosphere: v.atmosphere,
      cameraMove: v.cameraMove,
      characterPose: v.characterPose,
    };

    switch (scene.sceneType) {
      case "CinematicLocationScene":
        return {
          ...base,
          sceneType: "CinematicLocationScene" as const,
          ...world,
          character: { pose: v.characterPose, mood: moodFor(v.characterPose) },
          ...(v.characterOpacity !== undefined
            ? { characterOpacity: v.characterOpacity }
            : {}),
          ...(extra["characters"] ? pick("characters") : { speakerId: "protagonist" }),
          ...pick("crowd", "focusX"),
          ...(v.headline ? { headline: v.headline } : {}),
          ...(floatingUi ? { floatingUi } : {}),
        };

      case "PhoneChatScene":
        return {
          ...base,
          sceneType: "PhoneChatScene" as const,
          device: "phone" as const,
          contactName: "BİLİNMEYEN",
          contactStatus: "silinemez",
          appName: reel.meta.seriesName,
          mySpeaker: "protagonist",
          ...pick("contactName", "contactStatus", "appName", "uiStyle", "appearance", "clock", "amount"),
        };

      case "DataReportScene":
        return {
          ...base,
          sceneType: "DataReportScene" as const,
          title: v.headline ?? "SAPMA",
          ...(scene.chapter ? { subtitle: scene.chapter } : {}),
          stats: v.stats.map((s) => ({
            label: s.label,
            value: s.value,
            tone: scene.counterStatus === "red" ? ("accent" as const) : ("warning" as const),
          })),
          ...(lastCounter !== undefined && reel.meta.counterLabel
            ? {
                progress: {
                  label: reel.meta.counterLabel ?? "",
                  percent: Math.max(0, Math.min(100, lastCounter)),
                  tone: "warning" as const,
                },
              }
            : {}),
          bullets: v.bullets,
        };

      // V2 şablonları: alanlar motor şemasıyla aynı adda
      case "ComicGridScene":
      case "ArtifactFocusScene":
      case "SplitContrastScene":
      case "CctvMonitorScene":
      case "MapTrackerScene":
      case "PureStoryScene": {
        const { messages: _m, stats: _s, bullets: _b, characterPose: _p, ...fields } = extra;
        const { characterPose: _wp, ...shot } = world;
        const hasShot = scene.sceneType === "CctvMonitorScene" || scene.sceneType === "PureStoryScene";
        // yalnızca senaryoda yazılan alanlar geçer, içe aktarıcı varsayılanları değil
        const written = new Set(Object.keys(rawVisual.get(scene.id) ?? {}));
        return {
          ...base,
          ...(hasShot ? shot : {}),
          ...Object.fromEntries(Object.entries(fields).filter(([k]) => written.has(k) && k !== "location" && (k !== "variant" || scene.sceneType === "ArtifactFocusScene"))),
          ...(hasShot && fields["locationVariant"] ? { locationVariant: fields["locationVariant"] } : {}),
          sceneType: scene.sceneType,
        };
      }
    }
  });

  return episodeSchema.parse({
    title: `${reel.meta.seriesName} #${reel.meta.episodeNumber} — ${reel.meta.title}`,
    slug: `${reel.meta.seriesName.toLowerCase().replace(/\s+/g, "-")}-${reel.meta.episodeNumber}`,
    fps: reel.meta.fps,
    series: {
      name: reel.meta.seriesName,
      episodeNumber: reel.meta.episodeNumber,
      episodeTitle: reel.meta.title,
      recap: recapOf(reel.storyMemory),
    },
    ...(reel.youtube ? { youtube: reel.youtube } : {}),
    width: portrait ? 1080 : 1920,
    height: portrait ? 1920 : 1080,
    voiceModelId: process.env.ELEVENLABS_MODEL_ID ?? "eleven_v3",
    ...(reel.meta.theme ? { meta: { theme: reel.meta.theme } } : {}),
    speakers: [
      ...reel.characters
        .filter((c) => c.id !== "protagonist" && c.id !== "system")
        .map((c) => ({
          id: c.id,
          name: c.name,
          voiceId: TURKISH_VOICES[c.voice ?? "resul"],
          tone: "neutral" as const,
        })),
      {
        id: "protagonist",
        name: reel.characters.find((c) => c.id === "protagonist")?.name ?? "Ben",
        voiceId: DEFAULT_NARRATOR_VOICE,
        tone: "neutral",
      },
      {
        id: "system",
        name: reel.meta.seriesName,
        voiceId: DEFAULT_SYSTEM_VOICE,
        tone: "ai",
      },
    ],
    hud: {
      enabled: true,
      ...(reel.meta.counterLabel && reel.meta.secondaryCounterLabel
        ? { dual: { primaryLabel: reel.meta.counterLabel, secondaryLabel: reel.meta.secondaryCounterLabel } }
        : {}),
      ...(reel.meta.counterLabel && !reel.meta.secondaryCounterLabel
        ? {
            counter: {
              label: reel.meta.counterLabel,
              initialValue: firstCounter,
              prefix: counterPrefix,
              tone: "warning" as const,
            },
          }
        : {}),
      events: reel.meta.counterLabel && !reel.meta.secondaryCounterLabel ? hudEvents : [],
    },
    subtitles: { enabled: true, maxCharsPerChunk: 42 },
    scenes,
  });
};

const recapOf = (memory: unknown): string[] => {
  const parsed = z.looseObject({ keyEventsSoFar: z.array(z.string()) }).safeParse(memory);
  return parsed.success ? parsed.data.keyEventsSoFar : [];
};

/** Sohbet balonu hangi konuşmacıya ait: "me" anlatıcı, "other" sistem. */
const l0Speaker = (scene: ReelScene): string =>
  scene.lines[0]?.speaker ?? "protagonist";

const moodFor = (pose: ReelScene["visualData"]["characterPose"]) => {
  switch (pose) {
    case "shocked":
      return "tense" as const;
    case "sleeping":
      return "tired" as const;
    case "sitting_bed":
      return "tired" as const;
    default:
      return "tense" as const;
  }
};

/* ------------------------------------------------------------------ *
 * CLI
 * ------------------------------------------------------------------ */

const [inArg, outArg] = process.argv.slice(2);
const inFile = path.resolve(ROOT, inArg ?? "data/sapma.story.json");
const outFile = path.resolve(ROOT, outArg ?? "data/sapma.json");

const raw = normalizeStory(JSON.parse(fs.readFileSync(inFile, "utf8"))) as {
  scenes?: { id: string; visualData?: Record<string, unknown> }[];
};
for (const s of raw.scenes ?? []) rawVisual.set(s.id, s.visualData ?? {});
const reel = reelSchema.parse(raw);
if (reel.meta.theme) {
  const problems = checkVariety(reel);
  if (problems.length > 0) {
    console.error(`✗ Görsel çeşitlilik kuralları:\n  - ${problems.join("\n  - ")}`);
    process.exit(1);
  }
}
const episode = convert(reel);
fs.writeFileSync(outFile, `${JSON.stringify(episode, null, 2)}\n`, "utf8");

const words = reel.scenes.reduce(
  (n, s) => n + s.lines.reduce((m, l) => m + l.text.split(/\s+/).length, 0),
  0,
);
const cinematic = reel.scenes.filter(
  (s) => s.sceneType === "CinematicLocationScene",
).length;

console.log(`✓ ${path.relative(ROOT, outFile)}`);
console.log(
  `  ${reel.scenes.length} sahne · %${Math.round(
    (100 * cinematic) / reel.scenes.length,
  )} sinematik mekân · ${words} kelime · ${
    episode.width
  }×${episode.height}`,
);

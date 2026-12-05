/**
 * build-audio.ts — voiceover + frame-synchronisation pipeline.
 *
 *   npm run audio:mock       timing only, no API spend
 *   npm run audio:generate   real ElevenLabs voiceover
 *
 * Reads  data/episode.json
 * Writes data/episode.timed.json  (+ public/audio/*.mp3 in generate mode)
 *
 * Every frame number the renderer needs is computed here, so the React side
 * never has to guess a duration.
 */

import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import "dotenv/config";

import {
  episodeSchema,
  MAX_BREATH_FRAMES,
  MIN_BREATH_FRAMES,
  MOCK_WORDS_PER_SECOND,
  type Episode,
  type Line,
  type Scene,
} from "../src/types/episode";

/* ------------------------------------------------------------------ *
 * Paths & CLI
 * ------------------------------------------------------------------ */

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const rawArgs = process.argv.slice(2);
const option = (name: string): string | undefined => {
  const i = rawArgs.indexOf(`--${name}`);
  if (i >= 0 && rawArgs[i + 1]) return rawArgs[i + 1];
  const inline = rawArgs.find((a) => a.startsWith(`--${name}=`));
  return inline ? inline.slice(name.length + 3) : undefined;
};

/** Varsayılan bölüm dosyaları; --in / --out ile başka bir bölüm derlenebilir. */
const SOURCE = path.resolve(ROOT, option("in") ?? path.join("data", "episode.json"));
const TARGET = path.resolve(
  ROOT,
  option("out") ??
    (option("in")
      ? SOURCE.replace(/\.json$/, ".timed.json")
      : path.join("data", "episode.timed.json")),
);
const MANIFEST = path.join(ROOT, "data", ".audio-manifest.json");
const AUDIO_DIR = path.join(ROOT, "public", "audio");
const SFX_DIR = path.join(ROOT, "public", "sfx");

const args = rawArgs;
const flag = (name: string) => args.includes(`--${name}`);

const FORCE = flag("force");
const WANT_PLACEHOLDER_AUDIO = flag("placeholder-audio");
const API_KEY = process.env.ELEVENLABS_API_KEY?.trim();
const MOCK = flag("mock") || !API_KEY;

/* ------------------------------------------------------------------ *
 * Defaults
 * ------------------------------------------------------------------ */

/** Silence inserted after every line so dialogue never butts together. */
const DEFAULT_LINE_PAD_FRAMES = 7;
/** Frames before the first line of a scene starts speaking. */
const DEFAULT_LEAD_IN_FRAMES = 14;
const DEFAULT_CHAT_LEAD_IN_FRAMES = 24;
const DEFAULT_BREATH_FRAMES = 10;
/** No line is ever shorter than this, however few words it has. */
const MIN_LINE_FRAMES = 24;

const log = (...parts: unknown[]) => console.log(...parts);

/* ------------------------------------------------------------------ *
 * Small helpers
 * ------------------------------------------------------------------ */

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const wordCount = (text: string) =>
  text.trim().split(/\s+/).filter(Boolean).length;

const hashLine = (
  spokenText: string,
  voiceId: string | undefined,
  model: string,
  settings: Record<string, unknown>,
) =>
  createHash("sha1")
    .update(`${spokenText}|${voiceId ?? ""}|${model}|${JSON.stringify(settings)}`)
    .digest("hex")
    .slice(0, 16);

/** Minimal valid 16-bit PCM WAV of pure silence. */
const silentWav = (seconds: number, sampleRate = 22050): Buffer => {
  const samples = Math.max(1, Math.round(seconds * sampleRate));
  const dataBytes = samples * 2;
  const buffer = Buffer.alloc(44 + dataBytes);
  buffer.write("RIFF", 0, "ascii");
  buffer.writeUInt32LE(36 + dataBytes, 4);
  buffer.write("WAVE", 8, "ascii");
  buffer.write("fmt ", 12, "ascii");
  buffer.writeUInt32LE(16, 16); // fmt chunk size
  buffer.writeUInt16LE(1, 20); // PCM
  buffer.writeUInt16LE(1, 22); // mono
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28); // byte rate
  buffer.writeUInt16LE(2, 32); // block align
  buffer.writeUInt16LE(16, 34); // bits per sample
  buffer.write("data", 36, "ascii");
  buffer.writeUInt32LE(dataBytes, 40);
  return buffer;
};

/* ------------------------------------------------------------------ *
 * Duration probing: ffprobe -> music-metadata -> estimate
 * ------------------------------------------------------------------ */

const probeWithFfprobe = (file: string): number | null => {
  try {
    const out = execFileSync(
      "ffprobe",
      [
        "-v",
        "error",
        "-show_entries",
        "format=duration",
        "-of",
        "default=noprint_wrappers=1:nokey=1",
        file,
      ],
      { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] },
    );
    const seconds = Number.parseFloat(out.trim());
    return Number.isFinite(seconds) && seconds > 0 ? seconds : null;
  } catch {
    return null;
  }
};

const probeWithMusicMetadata = async (file: string): Promise<number | null> => {
  try {
    const { parseFile } = await import("music-metadata");
    const metadata = await parseFile(file);
    const seconds = metadata.format.duration;
    return seconds && seconds > 0 ? seconds : null;
  } catch {
    return null;
  }
};

const audioSeconds = async (file: string): Promise<number | null> =>
  probeWithFfprobe(file) ?? (await probeWithMusicMetadata(file));

/* ------------------------------------------------------------------ *
 * ElevenLabs
 * ------------------------------------------------------------------ */

const ELEVEN_ENDPOINT = "https://api.elevenlabs.io/v1/text-to-speech";

/** `eleven_v3` duygu etiketlerini ve yalnızca üç stability kademesini anlar. */
const isV3 = (modelId: string) => modelId.startsWith("eleven_v3");

/**
 * Robotik tonun ana sebebi yüksek stability'dir: ses her cümleyi aynı
 * düzlükte okur. v3'te 0.0 ("Creative") en oynak kademedir; eski modellerde
 * 0.30 civarı aynı işi görür.
 */
const defaultVoiceSettings = (modelId: string): Record<string, unknown> =>
  isV3(modelId)
    ? { stability: 0.0, similarity_boost: 0.75, style: 0.45, use_speaker_boost: true }
    : { stability: 0.3, similarity_boost: 0.78, style: 0.45, use_speaker_boost: true };

/**
 * v3, repliğin başındaki köşeli parantezli yönergeyi oyunculuk talimatı
 * olarak okur. Senaryodaki `stylePrompt` tam olarak budur.
 */
const withStyleTag = (text: string, stylePrompt: string | undefined, modelId: string) => {
  if (!stylePrompt || !isV3(modelId)) return text;
  if (text.trimStart().startsWith("[")) return text;
  return `[${stylePrompt.trim()}] ${text}`;
};

const synthesize = async (
  text: string,
  voiceId: string,
  modelId: string,
  settings: Record<string, unknown>,
): Promise<Buffer> => {
  const response = await fetch(
    `${ELEVEN_ENDPOINT}/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`,
    {
      method: "POST",
      headers: {
        "xi-api-key": API_KEY as string,
        "Content-Type": "application/json",
        Accept: "audio/mpeg",
      },
      body: JSON.stringify({
        text,
        model_id: modelId,
        voice_settings: settings,
      }),
    },
  );

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(
      `ElevenLabs ${response.status} ${response.statusText}: ${detail.slice(0, 400)}`,
    );
  }

  return Buffer.from(await response.arrayBuffer());
};

/* ------------------------------------------------------------------ *
 * Manifest (skip re-synthesising unchanged lines)
 * ------------------------------------------------------------------ */

type Manifest = Record<string, { hash: string; file: string }>;

const readManifest = (): Manifest => {
  if (!fs.existsSync(MANIFEST)) return {};
  try {
    return JSON.parse(fs.readFileSync(MANIFEST, "utf8")) as Manifest;
  } catch {
    return {};
  }
};

/* ------------------------------------------------------------------ *
 * Per-line audio + duration
 * ------------------------------------------------------------------ */

type LineResult = {
  audioSrc: string | null;
  speechInFrames: number;
};

const estimateFrames = (
  text: string,
  fps: number,
  wordsPerSecond: number,
): number =>
  Math.max(
    MIN_LINE_FRAMES,
    Math.round((wordCount(text) / wordsPerSecond) * fps),
  );

/** Each episode gets its own audio folder: line ids repeat across episodes. */
const audioFolder = (slug: string): string =>
  slug.normalize("NFKD").replace(/[^a-z0-9-]/g, "") || "episode";

const buildLine = async (
  line: Line,
  episode: Episode,
  manifest: Manifest,
): Promise<LineResult> => {
  const fps = episode.fps;
  const speaker = episode.speakers.find((s) => s.id === line.speaker);
  if (!speaker) {
    throw new Error(
      `Line "${line.id}" references unknown speaker "${line.speaker}".`,
    );
  }
  const wps = speaker.wordsPerSecond ?? MOCK_WORDS_PER_SECOND;

  if (line.silent) {
    return {
      audioSrc: null,
      speechInFrames: estimateFrames(line.text, fps, wps),
    };
  }

  if (MOCK) {
    const speechInFrames = estimateFrames(line.text, fps, wps);
    if (!WANT_PLACEHOLDER_AUDIO) {
      return { audioSrc: null, speechInFrames };
    }
    const key = `${audioFolder(episode.slug)}/${line.id}`;
    const file = path.join(AUDIO_DIR, `${key}.wav`);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, silentWav(speechInFrames / fps));
    return { audioSrc: `audio/${key}.wav`, speechInFrames };
  }

  /* ---- real voiceover ---- */
  if (!speaker.voiceId) {
    throw new Error(
      `Speaker "${speaker.id}" has no voiceId. Add one, or run \`npm run audio:mock\`.`,
    );
  }

  const modelId =
    process.env.ELEVENLABS_MODEL_ID?.trim() ||
    episode.voiceModelId ||
    "eleven_v3";

  const settings = {
    ...defaultVoiceSettings(modelId),
    ...(episode.voiceSettings ?? {}),
    ...(speaker.voiceSettings ?? {}),
  };
  const spoken = withStyleTag(line.text, line.stylePrompt, modelId);

  const key = `${audioFolder(episode.slug)}/${line.id}`;
  const relative = `audio/${key}.mp3`;
  const absolute = path.join(AUDIO_DIR, `${key}.mp3`);
  fs.mkdirSync(path.dirname(absolute), { recursive: true });
  const hash = hashLine(spoken, speaker.voiceId, modelId, settings);
  const cached = manifest[key];

  const reusable =
    !FORCE && cached?.hash === hash && fs.existsSync(absolute);

  if (reusable) {
    log(`  ↻ ${line.id} cached`);
  } else {
    log(`  ⤓ ${line.id} → ElevenLabs (${speaker.name})`);
    const audio = await synthesize(spoken, speaker.voiceId, modelId, settings);
    fs.writeFileSync(absolute, audio);
    manifest[key] = { hash, file: relative };
  }

  const seconds = await audioSeconds(absolute);
  const speechInFrames = seconds
    ? Math.max(MIN_LINE_FRAMES, Math.round(seconds * fps))
    : estimateFrames(line.text, fps, wps);

  if (!seconds) {
    log(
      `    ! could not probe ${line.id}; using the word-count estimate instead`,
    );
  }

  return { audioSrc: relative, speechInFrames };
};

/* ------------------------------------------------------------------ *
 * Scene + episode timing
 * ------------------------------------------------------------------ */

const leadInFor = (scene: Scene): number =>
  scene.leadInFrames ??
  (scene.sceneType === "PhoneChatScene"
    ? DEFAULT_CHAT_LEAD_IN_FRAMES
    : DEFAULT_LEAD_IN_FRAMES);

const breathFor = (scene: Scene): number =>
  clamp(
    scene.breathFrames ?? DEFAULT_BREATH_FRAMES,
    MIN_BREATH_FRAMES,
    MAX_BREATH_FRAMES,
  );

const buildEpisode = async (episode: Episode): Promise<Episode> => {
  const manifest = readManifest();
  let cursor = 0;

  for (const scene of episode.scenes) {
    log(`\n▸ ${scene.sceneType} · ${scene.id}`);
    const leadIn = leadInFor(scene);
    let sceneFrame = leadIn;

    for (const line of scene.lines) {
      const { audioSrc, speechInFrames } = await buildLine(
        line,
        episode,
        manifest,
      );
      const pad = line.padAfterFrames ?? DEFAULT_LINE_PAD_FRAMES;

      line.audioSrc = audioSrc;
      line.speechInFrames = speechInFrames;
      line.durationInFrames = speechInFrames + pad;
      line.startFrame = sceneFrame;
      line.absoluteStartFrame = cursor + sceneFrame;

      sceneFrame += line.durationInFrames;
    }

    const breath = breathFor(scene);
    const natural = sceneFrame + breath;
    const duration = Math.max(
      natural,
      scene.minDurationInFrames ?? 0,
      MIN_LINE_FRAMES,
    );

    scene.breathFrames = breath;
    scene.leadInFrames = leadIn;
    scene.startFrame = cursor;
    scene.durationInFrames = duration;
    cursor += duration;

    log(
      `  ${scene.lines.length} satır · ${duration} frame (${(
        duration / episode.fps
      ).toFixed(2)}s)`,
    );
  }

  /* ---- resolve HUD events declared as `afterLine` ---- */
  const lineIndex = new Map<string, Line>();
  for (const scene of episode.scenes) {
    for (const line of scene.lines) lineIndex.set(line.id, line);
  }

  for (const event of episode.hud.events) {
    if (typeof event.atFrame === "number") continue;
    if (!event.afterLine) {
      throw new Error("A HUD event needs either `afterLine` or `atFrame`.");
    }
    const line = lineIndex.get(event.afterLine);
    if (!line) {
      throw new Error(
        `HUD event references unknown line "${event.afterLine}".`,
      );
    }
    // fire just as the line lands, not after the trailing pad
    event.atFrame =
      (line.absoluteStartFrame ?? 0) + (line.speechInFrames ?? 0);
  }
  episode.hud.events.sort((a, b) => (a.atFrame ?? 0) - (b.atFrame ?? 0));

  episode.totalDurationInFrames = cursor;
  episode.builtAt = new Date().toISOString();
  episode.buildMode = MOCK ? "mock" : "elevenlabs";

  if (!MOCK) {
    fs.writeFileSync(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`);
  }

  return episode;
};

/* ------------------------------------------------------------------ *
 * Placeholder sfx so a missing asset never breaks a render
 * ------------------------------------------------------------------ */

const ensureSfx = (episode: Episode) => {
  const names = new Set<string>();
  for (const event of episode.hud.events) {
    if (event.sfx) names.add(event.sfx);
  }
  for (const scene of episode.scenes) {
    for (const line of scene.lines) {
      if (line.sfx) names.add(line.sfx);
    }
  }

  for (const name of names) {
    const file = path.join(SFX_DIR, name);
    if (fs.existsSync(file)) continue;
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, silentWav(0.35));
    log(`  + silent placeholder public/sfx/${name}`);
  }
};

/* ------------------------------------------------------------------ *
 * Main
 * ------------------------------------------------------------------ */

const main = async () => {
  if (!fs.existsSync(SOURCE)) {
    throw new Error(`Missing ${path.relative(ROOT, SOURCE)}`);
  }
  fs.mkdirSync(AUDIO_DIR, { recursive: true });
  fs.mkdirSync(SFX_DIR, { recursive: true });

  log(
    `\n${MOCK ? "MOCK" : "ELEVENLABS"} modu — ${path.relative(ROOT, SOURCE)}`,
  );
  if (MOCK && !API_KEY) {
    log("ELEVENLABS_API_KEY yok; süreler kelime sayısından tahmin edilecek.");
  }

  const raw = JSON.parse(fs.readFileSync(SOURCE, "utf8")) as unknown;
  const episode = episodeSchema.parse(raw);

  const built = await buildEpisode(episode);

  log("\nSes efektleri kontrol ediliyor…");
  ensureSfx(built);

  // validate the result against the schema before writing it out
  episodeSchema.parse(built);
  fs.writeFileSync(TARGET, `${JSON.stringify(built, null, 2)}\n`);

  const seconds = (built.totalDurationInFrames ?? 0) / built.fps;
  log(
    [
      "",
      `✓ ${path.relative(ROOT, TARGET)} yazıldı`,
      `  ${built.scenes.length} sahne · ${built.totalDurationInFrames} frame · ${seconds.toFixed(2)}s @ ${built.fps}fps`,
      `  HUD olayları: ${built.hud.events
        .map((e) => `${e.atFrame}f→${e.value}`)
        .join(", ") || "yok"}`,
      "",
    ].join("\n"),
  );
};

main().catch((error: unknown) => {
  console.error(
    `\n✗ build-audio başarısız: ${
      error instanceof Error ? error.message : String(error)
    }\n`,
  );
  process.exit(1);
});

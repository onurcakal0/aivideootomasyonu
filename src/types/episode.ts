import { z } from "zod";
import { THEME_IDS } from "../themes/themeIds";

/* ------------------------------------------------------------------ *
 * Global video constants
 * ------------------------------------------------------------------ */

export const FPS = 30;
export const VIDEO_WIDTH = 1920;
export const VIDEO_HEIGHT = 1080;

/** Words-per-second used by the mock timing estimator. */
export const MOCK_WORDS_PER_SECOND = 2.6;

/** Natural "breathing" pause inserted between scenes (frames). */
export const MIN_BREATH_FRAMES = 8;
export const MAX_BREATH_FRAMES = 12;

/* ------------------------------------------------------------------ *
 * Primitives
 * ------------------------------------------------------------------ */

export const toneSchema = z.enum([
  "neutral",
  "accent",
  "ai",
  "positive",
  "warning",
]);
export type Tone = z.infer<typeof toneSchema>;

export const sceneTypeSchema = z.enum([
  "CinematicLocationScene",
  "ChapterCard",
  "VectorCharacterScene",
  "PhoneChatScene",
  "SplitCallScene",
  "DataReportScene",
  "ComicGridScene",
  "ArtifactFocusScene",
  "SplitContrastScene",
  "CctvMonitorScene",
  "MapTrackerScene",
  "PureStoryScene",
]);
export type SceneType = z.infer<typeof sceneTypeSchema>;

export const moodSchema = z.enum(["neutral", "happy", "tense", "tired"]);
export type Mood = z.infer<typeof moodSchema>;

/* ---- Sinematik mekân katmanı ---- */

export const locationSchema = z.enum([
  "CitySkyline",
  "Street",
  "HomeExterior",
  "Bedroom",
  "LivingRoom",
  "Office",
  "School",
  "TransitCafe",
  "Elevator",
  "Casino",
  "MarketAisle",
  "HospitalRoom",
  "ParkBench",
  "Rooftop",
  "InterrogationRoom",
]);
export type LocationId = z.infer<typeof locationSchema>;

export const timeOfDaySchema = z.enum(["morning", "day", "sunset", "night"]);
export const atmosphereSchema = z.enum([
  "none",
  "rain",
  "snow",
  "dust_motes",
  "city_fog",
  "screen_glow",
  "neon_glow",
]);
export const cameraMoveSchema = z.enum([
  "static",
  "slow_zoom_in",
  "slow_zoom_out",
  "pan_left",
  "pan_right",
  "dramatic_push",
]);

/** "bust" webcam çerçevesidir ve varsayılandır; diğerleri tam boydur. */
export const characterPoseSchema = z.enum([
  "bust",
  "standing",
  "walking",
  "sitting_desk",
  "sitting_bed",
  "sleeping",
  "holding_phone",
  "shocked",
]);
export type CharacterPose = z.infer<typeof characterPoseSchema>;

/** Mekânın üstünde yüzen cam efektli UI parçaları. */
export const floatingUiSchema = z.object({
  kind: z.enum(["notification", "thought", "phone", "stat", "caption"]),
  title: z.string().optional(),
  text: z.string(),
  /** Sahne yüzdesi olarak konum; verilmezse türüne göre varsayılan yere oturur. */
  x: z.number().min(0).max(100).optional(),
  y: z.number().min(0).max(100).optional(),
  tone: toneSchema.optional(),
  /** Bu replik başlayınca belirir; verilmezse sahne başında. */
  afterLine: z.string().optional(),
  /** Kaç frame ekranda kalsın; verilmezse sahne sonuna kadar. */
  holdFrames: z.number().int().positive().optional(),
});
export type FloatingUi = z.infer<typeof floatingUiSchema>;

/* ------------------------------------------------------------------ *
 * Speakers
 * ------------------------------------------------------------------ */

/**
 * ElevenLabs ses ayarları. Düşük `stability` sesi daha oynak ve insansı
 * yapar — robotik tonun başlıca sebebi yüksek stability'dir. `eleven_v3`
 * yalnızca 0.0 (Creative) / 0.5 (Natural) / 1.0 (Robust) kabul eder.
 */
export const voiceSettingsSchema = z.object({
  stability: z.number().min(0).max(1).optional(),
  similarity_boost: z.number().min(0).max(1).optional(),
  style: z.number().min(0).max(1).optional(),
  use_speaker_boost: z.boolean().optional(),
  speed: z.number().min(0.7).max(1.2).optional(),
});

export const speakerSchema = z.object({
  /** Key referenced by `line.speaker`. */
  id: z.string(),
  /** Display name used in chat headers, call panels and subtitles. */
  name: z.string(),
  /** ElevenLabs voice id. Optional in mock mode. */
  voiceId: z.string().optional(),
  /** Drives accent colouring of bubbles, waveforms and name tags. */
  tone: toneSchema.default("neutral"),
  /** Per-speaker speaking rate override for mock timing (words/second). */
  wordsPerSecond: z.number().positive().optional(),
  /** Bu konuşmacıya özel ses ayarları; bölüm geneline üstün gelir. */
  voiceSettings: voiceSettingsSchema.optional(),
});
export type Speaker = z.infer<typeof speakerSchema>;

/* ------------------------------------------------------------------ *
 * Lines — the universal unit of audio + subtitle + timing
 * ------------------------------------------------------------------ */

export const lineSchema = z.object({
  /** Stable id, also used for the audio filename (`line_001` -> `line_001.mp3`). */
  id: z.string(),
  /** Speaker id. */
  speaker: z.string(),
  /** Spoken text (Turkish). Also used as the chat bubble / subtitle text. */
  text: z.string(),
  /**
   * Oyunculuk yönergesi. `eleven_v3` ile repliğin başına ses etiketi olarak
   * geçer (ör. "[nefes nefese]"); eski modellerde yok sayılır.
   */
  stylePrompt: z.string().optional(),
  /** Chat / call side. Defaults are derived from the speaker order. */
  side: z.enum(["left", "right"]).optional(),
  /** Optional sfx file under `public/sfx/`. */
  sfx: z.string().optional(),
  /** Skip TTS for this line but still reserve time (beats, silent reactions). */
  silent: z.boolean().optional(),
  /** Set false to hide this line from the kinetic subtitle layer. */
  subtitle: z.boolean().optional(),
  /** Frames of "typing…" indicator before the bubble lands (chat scenes). */
  typingFrames: z.number().int().nonnegative().optional(),
  /**
   * Chat scenes only: set false for narration that should be heard and
   * subtitled over the conversation without becoming a message bubble.
   */
  bubble: z.boolean().optional(),
  /** Extra pause after this line, in frames. */
  padAfterFrames: z.number().int().nonnegative().optional(),

  /* ---- Filled in by scripts/build-audio.ts ---- */
  /** Public-relative audio path, e.g. `audio/line_001.mp3`. Null when silent. */
  audioSrc: z.string().nullable().optional(),
  /** Real (or estimated) duration in frames, including `padAfterFrames`. */
  durationInFrames: z.number().int().positive().optional(),
  /** Audio-only duration, excluding padding. */
  speechInFrames: z.number().int().nonnegative().optional(),
  /** Start frame relative to the parent scene. */
  startFrame: z.number().int().nonnegative().optional(),
  /** Start frame relative to the whole episode. */
  absoluteStartFrame: z.number().int().nonnegative().optional(),
});
export type Line = z.infer<typeof lineSchema>;
export type VoiceSettings = z.infer<typeof voiceSettingsSchema>;

/* ------------------------------------------------------------------ *
 * Vector character description
 * ------------------------------------------------------------------ */

export const characterSchema = z.object({
  name: z.string().optional(),
  skin: z.string().default("#E8C4A2"),
  hair: z.string().default("#1F2937"),
  shirt: z.string().default("#8B5CF6"),
  accent: z.string().optional(),
  mood: moodSchema.default("neutral"),
  glasses: z.boolean().default(false),
  /** Horizontal nudge in px, for composing two characters in one frame. */
  offsetX: z.number().default(0),
  scale: z.number().positive().default(1),
  /** Duruş. Varsayılan "bust" eski sahneleri aynen korur. */
  pose: characterPoseSchema.optional(),
});
export type CharacterDef = z.infer<typeof characterSchema>;

export const environmentSchema = z.enum([
  "room",
  "office",
  "night",
  "void",
]);
export type Environment = z.infer<typeof environmentSchema>;

/* ------------------------------------------------------------------ *
 * Prosedürel karakter fabrikası
 * ------------------------------------------------------------------ */

export const silhouetteSchema = z.enum(["slim", "broad", "tall", "elderly", "child"]);
export const skinToneSchema = z.enum(["porcelain", "light", "medium", "tan", "deep"]);
export const hairStyleSchema = z.enum(["short", "messy", "long", "bun", "bald", "hijab", "curly"]);
export const outfitSchema = z.enum(["hoodie", "suit", "coat", "tshirt", "uniform", "doctor_coat", "jacket"]);
export const accessorySchema = z.enum(["none", "glasses", "headphones", "backpack", "hat", "scarf"]);
export const expressionSchema = z.enum(["neutral", "shocked", "worried", "smirk", "angry", "tired"]);
export const bodyPoseSchema = z.enum(["standing", "walking", "sitting", "holding_object", "pointing", "turning_back"]);

export const characterConfigSchema = z.object({
  id: z.string(),
  name: z.string(),
  silhouette: silhouetteSchema.default("slim"),
  skinTone: skinToneSchema.default("light"),
  hairStyle: hairStyleSchema.default("short"),
  hairColor: z.string().default("#2B211C"),
  outfit: outfitSchema.default("tshirt"),
  outfitColor: z.string().default("#4F6D7A"),
  accessory: accessorySchema.default("none"),
  expression: expressionSchema.default("neutral"),
  pose: bodyPoseSchema.default("standing"),
});
export type CharacterConfig = z.infer<typeof characterConfigSchema>;

export const castMemberSchema = z.object({
  config: characterConfigSchema,
  position: z.enum(["left", "center", "right", "far"]).default("center"),
  facing: z.enum(["left", "right"]).default("right"),
  /** Konuşunca ağzı oynayan konuşmacı; verilmezse `config.id`. */
  speakerId: z.string().optional(),
  /** Sahneye özel ifade / duruş; karakter tanımını ezer. */
  expression: expressionSchema.optional(),
  pose: bodyPoseSchema.optional(),
  opacity: z.number().min(0).max(1).optional(),
});
export type CastMember = z.infer<typeof castMemberSchema>;

const castSchema = z.array(castMemberSchema).max(3);
const crowdSchema = z.number().int().min(0).max(14);

/* ------------------------------------------------------------------ *
 * Scene payloads
 * ------------------------------------------------------------------ */

export const themeIdSchema = z.enum(THEME_IDS);

const sceneBaseShape = {
  /* ---- Çift sayaç ve gerilim (hepsi opsiyonel) ---- */
  counterValue: z.string().optional(),
  counterStatus: z.enum(["neutral", "green", "red"]).optional(),
  /** Sahne başındaki kalan süre; ekranda canlı olarak geri sayar. */
  timeLeft: z.string().regex(/^\d{2}:\d{2}:\d{2}$/).optional(),
  /** 0 → 1: kırmızı nabız ve titreme. */
  panicLevel: z.number().min(0).max(1).optional(),
  /** Bölüm temasını bu sahnede ezer. */
  theme: themeIdSchema.optional(),
  /** Unique scene id. */
  id: z.string(),
  /** Frames before the first line starts talking. */
  leadInFrames: z.number().int().nonnegative().optional(),
  /** Frames held after the last line ends (clamped to 8–12 by the pipeline). */
  breathFrames: z.number().int().nonnegative().optional(),
  /** Floor for the scene length — useful for line-less chapter cards. */
  minDurationInFrames: z.number().int().positive().optional(),
  /** Overrides the episode-level HUD day/time label while this scene plays. */
  dayLabel: z.string().optional(),
  /** Hide the HUD entirely for this scene (e.g. chapter cards). */
  hideHud: z.boolean().optional(),
  /** Spoken lines that drive the audio, the subtitles and the timing. */
  lines: z.array(lineSchema).default([]),

  /* ---- Sinematik mekân alanları (hepsi opsiyonel, eski sahneler bozulmaz) ---- */
  location: locationSchema.optional(),
  locationVariant: z.string().optional(),
  timeOfDay: timeOfDaySchema.optional(),
  atmosphere: atmosphereSchema.optional(),
  cameraMove: cameraMoveSchema.optional(),
  characterPose: characterPoseSchema.optional(),
  floatingUi: z.array(floatingUiSchema).optional(),

  /* ---- Filled in by scripts/build-audio.ts ---- */
  durationInFrames: z.number().int().positive().optional(),
  startFrame: z.number().int().nonnegative().optional(),
};

export const chapterCardSceneSchema = z.object({
  ...sceneBaseShape,
  sceneType: z.literal("ChapterCard"),
  kicker: z.string().optional(),
  title: z.string(),
  subtitle: z.string().optional(),
  tone: toneSchema.default("accent"),
});

export const vectorCharacterSceneSchema = z.object({
  ...sceneBaseShape,
  sceneType: z.literal("VectorCharacterScene"),
  environment: environmentSchema.default("room"),
  characters: z.array(characterSchema).min(1),
  /** Maps `speaker.id` -> index in `characters` so the right mouth moves. */
  speakerMap: z.record(z.string(), z.number().int().nonnegative()).optional(),
  caption: z.string().optional(),
  /** Text shown on the desk monitor, if the environment has one. */
  monitorText: z.string().optional(),
});

export const phoneChatSceneSchema = z.object({
  ...sceneBaseShape,
  sceneType: z.literal("PhoneChatScene"),
  device: z.enum(["phone", "desktop"]).default("phone"),
  contactName: z.string(),
  contactStatus: z.string().optional(),
  /** Telefonun hangi ekranı çizilecek. */
  uiStyle: z
    .enum(["chat", "incoming_call", "bank_app", "news_breaking", "notes_app", "lockscreen"])
    .default("chat"),
  /** Cihazın açık/koyu görünümü; verilmezse temadan gelir. */
  appearance: z.enum(["light", "dark"]).optional(),
  /** `lockscreen` saati. */
  clock: z.string().optional(),
  /** `bank_app` bakiyesi. */
  amount: z.string().optional(),
  /** Speaker id rendered on the right (the "me" side). */
  mySpeaker: z.string().optional(),
  appName: z.string().optional(),
});

export const callPanelSchema = z.object({
  speaker: z.string(),
  label: z.string().optional(),
  camera: z.enum(["on", "off"]).default("on"),
  character: characterSchema.optional(),
  initials: z.string().optional(),
  badge: z.string().optional(),
});
export type CallPanel = z.infer<typeof callPanelSchema>;

export const splitCallSceneSchema = z.object({
  ...sceneBaseShape,
  sceneType: z.literal("SplitCallScene"),
  title: z.string().optional(),
  meetingCode: z.string().optional(),
  panels: z.tuple([callPanelSchema, callPanelSchema]),
});

export const statCardSchema = z.object({
  label: z.string(),
  value: z.string(),
  unit: z.string().optional(),
  delta: z.string().optional(),
  tone: toneSchema.default("neutral"),
});
export type StatCard = z.infer<typeof statCardSchema>;

export const dataReportSceneSchema = z.object({
  ...sceneBaseShape,
  sceneType: z.literal("DataReportScene"),
  title: z.string(),
  subtitle: z.string().optional(),
  stats: z.array(statCardSchema).default([]),
  progress: z
    .object({
      label: z.string(),
      percent: z.number().min(0).max(100),
      tone: toneSchema.default("positive"),
    })
    .optional(),
  bullets: z.array(z.string()).default([]),
});

export const cinematicLocationSceneSchema = z.object({
  ...sceneBaseShape,
  sceneType: z.literal("CinematicLocationScene"),
  /** Hangi mekân çizilecek. */
  location: locationSchema,
  /** Mekânın alt türü, ör. School için "classroom" | "hallway". */
  locationVariant: z.string().optional(),
  /** Sahnede duran karakter. Verilmezse mekân boş kalır. */
  character: characterSchema.optional(),
  /** Karakterin duruşu; mekânın perspektif noktasına oturur. */
  characterPose: characterPoseSchema.optional(),
  /** Karakterin mekândaki çapa noktasını elle ez. */
  characterAnchor: z
    .object({ x: z.number(), y: z.number(), scale: z.number().positive() })
    .optional(),
  /** 9:16 kırpmasının ortalanacağı yatay nokta (1920 koordinatı). */
  focusX: z.number().optional(),
  /** Karakterin görünürlüğü: 1 tam, düştükçe figür saydamlaşıp silikleşir. */
  characterOpacity: z.number().min(0).max(1).optional(),
  /** Konuşunca ağzı oynayacak konuşmacı. */
  speakerId: z.string().optional(),
  headline: z.string().optional(),
  /** V2: 1–3 prosedürel karakter. Verilirse `character` yerine bunlar çizilir. */
  characters: castSchema.optional(),
  /** Arka plan kalabalığındaki siluet sayısı. */
  crowd: crowdSchema.optional(),
});

/* ---- V2 sahne şablonları ---- */

/** Panel ve çerçeve içi sahnelerin ortak mekân tarifi. */
const shotShape = {
  location: locationSchema,
  locationVariant: z.string().optional(),
  timeOfDay: timeOfDaySchema.optional(),
  atmosphere: atmosphereSchema.optional(),
  cameraMove: cameraMoveSchema.optional(),
  characters: castSchema.optional(),
  crowd: crowdSchema.optional(),
  focusX: z.number().optional(),
};

export const comicPanelSchema = z.object({
  ...shotShape,
  caption: z.string().optional(),
  bubble: z.string().optional(),
  /** Panele vurulan kırmızı damga. */
  badge: z.string().optional(),
  /** Panel bu replik başlarken açılır; verilmezse panel sırasındaki replikle. */
  afterLine: z.string().optional(),
});
export type ComicPanel = z.infer<typeof comicPanelSchema>;

export const comicGridSceneSchema = z.object({
  ...sceneBaseShape,
  sceneType: z.literal("ComicGridScene"),
  headline: z.string().optional(),
  panels: z.array(comicPanelSchema).min(2).max(3),
});

export const artifactVariantSchema = z.enum([
  "handwritten_note",
  "newspaper_clip",
  "receipt_bill",
  "train_ticket",
  "id_card",
  "sticky_note",
  "envelope",
]);
export type ArtifactVariant = z.infer<typeof artifactVariantSchema>;

export const artifactFocusSceneSchema = z.object({
  ...sceneBaseShape,
  sceneType: z.literal("ArtifactFocusScene"),
  variant: artifactVariantSchema,
  surface: z.enum(["table", "hand"]).default("table"),
  title: z.string(),
  body: z.array(z.string()).max(8).default([]),
  footer: z.string().optional(),
  /** `title`, `body` veya `footer` içinde birebir geçen vurgulanacak parça. */
  highlight: z.string().optional(),
  mark: z.enum(["circle", "underline"]).default("circle"),
  highlightAfterLine: z.string().optional(),
});

const splitHalfSchema = z.object({
  ...shotShape,
  label: z.string(),
  badge: z.string().optional(),
  theme: themeIdSchema.optional(),
});
export type SplitHalf = z.infer<typeof splitHalfSchema>;

export const splitContrastSceneSchema = z.object({
  ...sceneBaseShape,
  sceneType: z.literal("SplitContrastScene"),
  top: splitHalfSchema,
  bottom: splitHalfSchema,
  /** Alt yarı bu replikle belirir; verilmezse sahne başında. */
  bottomAfterLine: z.string().optional(),
});

export const cctvMonitorSceneSchema = z.object({
  ...sceneBaseShape,
  ...shotShape,
  sceneType: z.literal("CctvMonitorScene"),
  mode: z.enum(["security", "dashcam"]).default("security"),
  cameraCode: z.string().default("CAM-01"),
  startClock: z.string().regex(/^\d{2}:\d{2}:\d{2}$/).default("00:00:00"),
  dateLabel: z.string().optional(),
  annotation: z.string().optional(),
});

const mapPointSchema = z.object({
  label: z.string(),
  /** Harita yüzdesi, 0–100. */
  x: z.number().min(0).max(100),
  y: z.number().min(0).max(100),
});

export const mapTrackerSceneSchema = z.object({
  ...sceneBaseShape,
  sceneType: z.literal("MapTrackerScene"),
  title: z.string().optional(),
  from: mapPointSchema,
  to: mapPointSchema,
  distanceLabel: z.string().optional(),
  etaLabel: z.string().optional(),
});

export const pureStorySceneSchema = z.object({
  ...sceneBaseShape,
  ...shotShape,
  sceneType: z.literal("PureStoryScene"),
});

export const sceneSchema = z.discriminatedUnion("sceneType", [
  cinematicLocationSceneSchema,
  chapterCardSceneSchema,
  vectorCharacterSceneSchema,
  phoneChatSceneSchema,
  splitCallSceneSchema,
  dataReportSceneSchema,
  comicGridSceneSchema,
  artifactFocusSceneSchema,
  splitContrastSceneSchema,
  cctvMonitorSceneSchema,
  mapTrackerSceneSchema,
  pureStorySceneSchema,
]);
export type Scene = z.infer<typeof sceneSchema>;

export type ChapterCardScene = z.infer<typeof chapterCardSceneSchema>;
export type VectorCharacterScene = z.infer<typeof vectorCharacterSceneSchema>;
export type PhoneChatScene = z.infer<typeof phoneChatSceneSchema>;
export type SplitCallScene = z.infer<typeof splitCallSceneSchema>;
export type DataReportScene = z.infer<typeof dataReportSceneSchema>;
export type CinematicLocationScene = z.infer<
  typeof cinematicLocationSceneSchema
>;
export type ComicGridScene = z.infer<typeof comicGridSceneSchema>;
export type ArtifactFocusScene = z.infer<typeof artifactFocusSceneSchema>;
export type SplitContrastScene = z.infer<typeof splitContrastSceneSchema>;
export type CctvMonitorScene = z.infer<typeof cctvMonitorSceneSchema>;
export type MapTrackerScene = z.infer<typeof mapTrackerSceneSchema>;
export type PureStoryScene = z.infer<typeof pureStorySceneSchema>;

/* ------------------------------------------------------------------ *
 * HUD
 * ------------------------------------------------------------------ */

export const hudEventSchema = z.object({
  /** Fire right after this line finishes. Resolved to `atFrame` by the pipeline. */
  afterLine: z.string().optional(),
  /** Fire at this absolute episode frame. Takes precedence over `afterLine`. */
  atFrame: z.number().int().nonnegative().optional(),
  /** New counter value. */
  value: z.number(),
  tone: toneSchema.optional(),
  sfx: z.string().optional(),
  /** Optional one-off caption shown under the counter when it pops. */
  note: z.string().optional(),
});
export type HudEvent = z.infer<typeof hudEventSchema>;

export const hudSchema = z.object({
  enabled: z.boolean().default(true),
  counter: z
    .object({
      label: z.string(),
      initialValue: z.number(),
      prefix: z.string().optional(),
      suffix: z.string().optional(),
      tone: toneSchema.default("accent"),
    })
    .optional(),
  /** Verilirse tek sayaç yerine sahne verisinden beslenen çift sayaç çizilir. */
  dual: z.object({ primaryLabel: z.string(), secondaryLabel: z.string() }).optional(),
  /** Top-left day / clock chip, e.g. `GÜN 14 | 09:07`. */
  dayLabel: z.string().optional(),
  events: z.array(hudEventSchema).default([]),
});
export type Hud = z.infer<typeof hudSchema>;

/* ------------------------------------------------------------------ *
 * Episode
 * ------------------------------------------------------------------ */

/** YouTube Shorts yayın bilgisi (scripts/upload-youtube.ts). */
export const youtubeSchema = z.object({
  title: z.string().min(1).max(100),
  description: z.string().max(5000),
  tags: z.array(z.string()).default([]),
  /** Videonun ilk yorumu. API yorumu sabitleyemez; sabitleme elle yapılır. */
  pinnedComment: z.string().optional(),
  categoryId: z.string().optional(),
});
export type YoutubeMeta = z.infer<typeof youtubeSchema>;

export const seriesInfoSchema = z.object({
  name: z.string(),
  episodeNumber: z.number().int().positive(),
  episodeTitle: z.string(),
  /** storyMemory.keyEventsSoFar; açıklama üretiminde özet olarak kullanılır. */
  recap: z.array(z.string()).default([]),
});

export const episodeSchema = z.object({
  title: z.string(),
  slug: z.string().default("episode"),
  fps: z.number().int().positive().default(FPS),
  width: z.number().int().positive().default(VIDEO_WIDTH),
  height: z.number().int().positive().default(VIDEO_HEIGHT),
  /** Default ElevenLabs model for every speaker. */
  voiceModelId: z.string().optional(),
  series: seriesInfoSchema.optional(),
  youtube: youtubeSchema.optional(),
  /** Bölüm geneli ses ayarları. */
  voiceSettings: voiceSettingsSchema.optional(),
  speakers: z.array(speakerSchema).min(1),
  /** V2 bölüm kimliği. Verilmeyen (eski) bölümler `noir_dark` kalır. */
  meta: z.object({ theme: themeIdSchema.default("noir_dark") }).optional(),
  hud: hudSchema.default({ enabled: true, events: [] }),
  subtitles: z
    .object({
      enabled: z.boolean().default(true),
      maxCharsPerChunk: z.number().int().positive().default(76),
    })
    .default({ enabled: true, maxCharsPerChunk: 76 }),
  music: z
    .object({
      src: z.string(),
      volume: z.number().min(0).max(1).default(0.14),
    })
    .optional(),
  scenes: z.array(sceneSchema).min(1),

  /* ---- Filled in by scripts/build-audio.ts ---- */
  totalDurationInFrames: z.number().int().positive().optional(),
  builtAt: z.string().optional(),
  buildMode: z.enum(["mock", "elevenlabs"]).optional(),
});
export type Episode = z.infer<typeof episodeSchema>;

/* ------------------------------------------------------------------ *
 * Timing helpers (render-side, fail loudly on un-built data)
 * ------------------------------------------------------------------ */

export const requireSceneTiming = (
  scene: Scene,
): { startFrame: number; durationInFrames: number } => {
  if (
    scene.startFrame === undefined ||
    scene.durationInFrames === undefined
  ) {
    throw new Error(
      `Scene "${scene.id}" has no timing. Run \`npm run audio:mock\` to build data/episode.timed.json.`,
    );
  }
  return {
    startFrame: scene.startFrame,
    durationInFrames: scene.durationInFrames,
  };
};

export const requireLineTiming = (
  line: Line,
): { startFrame: number; durationInFrames: number; speechInFrames: number } => {
  if (line.startFrame === undefined || line.durationInFrames === undefined) {
    throw new Error(
      `Line "${line.id}" has no timing. Run \`npm run audio:mock\` first.`,
    );
  }
  return {
    startFrame: line.startFrame,
    durationInFrames: line.durationInFrames,
    speechInFrames: line.speechInFrames ?? line.durationInFrames,
  };
};

export const totalDuration = (episode: Episode): number => {
  if (episode.totalDurationInFrames) {
    return episode.totalDurationInFrames;
  }
  return episode.scenes.reduce(
    (acc, scene) => acc + (scene.durationInFrames ?? 0),
    0,
  );
};

export const findSpeaker = (
  episode: Episode,
  speakerId: string,
): Speaker | undefined => episode.speakers.find((s) => s.id === speakerId);

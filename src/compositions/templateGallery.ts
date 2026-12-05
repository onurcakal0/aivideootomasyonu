import { episodeSchema, type Episode } from "../types/episode";

export const GALLERY_SHOT_FRAMES = 60;

const deniz = { id: "deniz", name: "Deniz", silhouette: "slim", skinTone: "light", hairStyle: "messy", hairColor: "#3A261C", outfit: "hoodie", outfitColor: "#C4593B" };
const aylin = { id: "aylin", name: "Aylin", silhouette: "tall", skinTone: "tan", hairStyle: "long", hairColor: "#1C1412", outfit: "coat", outfitColor: "#4F6D7A", accessory: "scarf" };
const riza = { id: "riza", name: "Rıza Bey", silhouette: "elderly", skinTone: "medium", hairStyle: "bald", hairColor: "#C9C6C0", outfit: "jacket", outfitColor: "#6B7A4E", accessory: "glasses" };
const doktor = { id: "doktor", name: "Dr. Sena", silhouette: "slim", skinTone: "porcelain", hairStyle: "bun", hairColor: "#8A4B2A", outfit: "doctor_coat", outfitColor: "#3E7CB1", accessory: "glasses" };
const memur = { id: "memur", name: "Memur", silhouette: "broad", skinTone: "deep", hairStyle: "short", hairColor: "#14100E", outfit: "uniform", outfitColor: "#33415C", accessory: "hat" };
const efe = { id: "efe", name: "Efe", silhouette: "child", skinTone: "light", hairStyle: "curly", hairColor: "#6A4428", outfit: "tshirt", outfitColor: "#E9A23B", accessory: "backpack" };
const nur = { id: "nur", name: "Nur", silhouette: "slim", skinTone: "medium", hairStyle: "hijab", hairColor: "#7A4E6B", outfit: "jacket", outfitColor: "#2F6A62" };
const patron = { id: "patron", name: "Kaan", silhouette: "broad", skinTone: "light", hairStyle: "short", hairColor: "#2B211C", outfit: "suit", outfitColor: "#27303F", accessory: "headphones" };

const as = (config: object, position: string, facing = "right", extra: object = {}) => ({ config, position, facing, ...extra });

type Shot = { theme: string; label: string; text: string; scene: Record<string, unknown>; extraLines?: string[] };

const SHOTS: Shot[] = [
  /* ---- 6 yeni şablon ---- */
  {
    theme: "warm_editorial", label: "ComicGrid", text: "Her şey bir kasada başladı.",
    extraLines: ["Sonra asansör durdu.", "Ve kimse konuşmadı."],
    scene: {
      sceneType: "ComicGridScene",
      panels: [
        { location: "MarketAisle", locationVariant: "checkout", caption: "09:10", bubble: "Bu benim sıram.", characters: [as(riza, "left", "right", { pose: "pointing", expression: "angry" }), as(deniz, "right", "left", { expression: "shocked" })] },
        { location: "Elevator", caption: "09:14", characters: [as(deniz, "left", "right", { expression: "worried" }), as(aylin, "right", "left")] },
        { location: "ParkBench", caption: "09:30", bubble: "Haklıydı.", characters: [as(riza, "center", "left", { pose: "sitting", expression: "tired" })] },
      ],
    },
  },
  {
    theme: "retro_analog", label: "ArtifactFocus", text: "Notun altında dünün tarihi vardı.",
    scene: { sceneType: "ArtifactFocusScene", variant: "handwritten_note", surface: "table", title: "Rıza Bey,", body: ["Anahtarı paspasın", "altına bırakma.", "Saat 23:14'te", "biri alacak."], footer: "— 4 numara", highlight: "23:14'te" },
  },
  {
    theme: "daylight_clean", label: "SplitContrast", text: "Beklenti başka, gerçek başka.",
    scene: {
      sceneType: "SplitContrastScene",
      top: { label: "BEKLENTİ", location: "Rooftop", timeOfDay: "sunset", characters: [as(aylin, "left", "right", { expression: "smirk" }), as(deniz, "right", "left", { expression: "smirk" })] },
      bottom: { label: "GERÇEK", theme: "clinical_white", location: "HospitalRoom", locationVariant: "waiting", characters: [as(deniz, "center", "right", { pose: "sitting", expression: "tired" })] },
    },
  },
  {
    theme: "noir_dark", label: "CctvMonitor", text: "Kamera saat on bir on dörtte onu gördü.",
    scene: { sceneType: "CctvMonitorScene", location: "HospitalRoom", locationVariant: "corridor", cameraCode: "CAM-04 | LOBİ", startClock: "23:14:07", dateLabel: "04.12.2026", annotation: "TANIMSIZ KİŞİ", characters: [as(memur, "left", "right"), as(deniz, "far", "left")] },
  },
  {
    theme: "warm_editorial", label: "MapTracker", text: "Telefonu evde, kendisi iki kilometre ötedeydi.",
    scene: { sceneType: "MapTrackerScene", title: "Son güzergâh", from: { label: "Ev", x: 12, y: 82 }, to: { label: "Eski istasyon", x: 80, y: 14 }, distanceLabel: "2,4 km", etaLabel: "31 dk" },
  },
  {
    theme: "daylight_clean", label: "PureStory", text: "Bankta yer açtı. Sanki beni bekliyordu.",
    scene: { sceneType: "PureStoryScene", location: "ParkBench", timeOfDay: "day", characters: [as(nur, "left", "right", { expression: "neutral" }), as(efe, "right", "left", { expression: "smirk" })] },
  },
  /* ---- telefonun 6 yüzü ---- */
  ...(
    [
      ["noir_dark", "incoming_call", { contactName: "Annem", contactStatus: "mobil" }, ["Açma."]],
      ["clinical_white", "bank_app", { contactName: "Hesabım", amount: "₺ 48.210,00" }, ["Gelen +48.000 ₺ · R. Aksoy", "Market -214 ₺", "Fatura -386 ₺"]],
      ["warm_editorial", "news_breaking", { contactName: "Şehir Haber" }, ["Kayıp tren bileti 12 yıl sonra bulundu", "Yetkililer açıklama yapmadı."]],
      ["retro_analog", "notes_app", { contactName: "Yapılacaklar", contactStatus: "Dün 23:14" }, ["1. Kapıyı kilitle", "2. Aynaya bakma"]],
      ["daylight_clean", "lockscreen", { contactName: "Takvim", contactStatus: "4 Aralık Cuma", clock: "09:14" }, ["10:00 · Duruşma", "Annenden 3 cevapsız arama"]],
      ["clinical_white", "chat", { contactName: "Deney Merkezi", appName: "mesaj", mySpeaker: "me", appearance: "dark" }, ["Sonuçlarınız hazır.", "Hangi sonuçlar?"]],
    ] as const
  ).map(([theme, uiStyle, fields, texts]) => ({
    theme, label: `Telefon · ${uiStyle}`, text: texts[0],
    extraLines: texts.slice(1),
    scene: { sceneType: "PhoneChatScene", uiStyle, ...fields },
  })),
  /* ---- 6 yeni mekân + eski mekânın temaya uyumu ---- */
  { theme: "warm_editorial", label: "Asansör", text: "Dördüncü katta kapı açılmadı.", scene: { sceneType: "CinematicLocationScene", location: "Elevator", characters: [as(patron, "left", "right"), as(nur, "right", "left", { expression: "worried" })] } },
  { theme: "daylight_clean", label: "Market", text: "Kasada herkes sustu.", scene: { sceneType: "CinematicLocationScene", location: "MarketAisle", locationVariant: "aisle", timeOfDay: "day", crowd: 5, characters: [as(efe, "center", "right", { pose: "holding_object" })] } },
  { theme: "clinical_white", label: "Hastane", text: "Monitör bir an düz çizgi çizdi.", scene: { sceneType: "CinematicLocationScene", location: "HospitalRoom", locationVariant: "room", timeOfDay: "day", characters: [as(doktor, "center", "left", { expression: "worried" }), as(aylin, "right", "left")] } },
  { theme: "retro_analog", label: "Park", text: "Aynı bank, yirmi yıl önce.", scene: { sceneType: "CinematicLocationScene", location: "ParkBench", locationVariant: "autumn", timeOfDay: "sunset", characters: [as(riza, "left", "right"), as(efe, "right", "left", { pose: "walking" })] } },
  { theme: "noir_dark", label: "Çatı", text: "Arkasını döndü.", scene: { sceneType: "CinematicLocationScene", location: "Rooftop", timeOfDay: "night", characters: [as(deniz, "left", "right", { pose: "turning_back" }), as(patron, "right", "left", { pose: "pointing" })] } },
  { theme: "noir_dark", label: "Sorgu", text: "O gece neredeydin?", scene: { sceneType: "CinematicLocationScene", location: "InterrogationRoom", characters: [as(memur, "left", "right", { pose: "sitting", expression: "angry" }), as(deniz, "right", "left", { pose: "sitting", expression: "worried" })] } },
  { theme: "warm_editorial", label: "Eski mekân", text: "Eski odalar da temaya uyuyor.", scene: { sceneType: "CinematicLocationScene", location: "Bedroom", timeOfDay: "day", characters: [as(aylin, "center", "right")] } },
  { theme: "clinical_white", label: "Eski rapor", text: "Eski kartlar da öyle.", scene: { sceneType: "DataReportScene", title: "TEST SONUCU", stats: [{ label: "Uyum", value: "%12", tone: "warning" }, { label: "Süre", value: "9 dk" }], progress: { label: "Güven", percent: 34, tone: "ai" }, bullets: ["Denek soruyu tekrarladı"] } },
];

/** 5 tema ve bütün V2 şablonları, ikişer saniyelik sahneler hâlinde. */
export const buildTemplateGallery = (): Episode => {
  const scenes = SHOTS.map((shot, index) => {
    const texts = [shot.text, ...(shot.extraLines ?? [])];
    const slot = Math.floor(40 / texts.length);
    const startFrame = index * GALLERY_SHOT_FRAMES;
    const speaker = shot.scene["sceneType"] === "PureStoryScene" ? "nur" : "me";
    return {
      ...shot.scene,
      id: `gallery_${index + 1}`,
      theme: shot.theme,
      dayLabel: shot.label,
      startFrame,
      durationInFrames: GALLERY_SHOT_FRAMES,
      lines: texts.map((text, i) => ({
        id: `g${index}_${i}`,
        speaker,
        text,
        silent: true,
        side: i % 2 ? "right" : "left",
        typingFrames: 6,
        subtitle: i === 0,
        startFrame: 2 + i * slot,
        durationInFrames: i === texts.length - 1 ? GALLERY_SHOT_FRAMES - 2 - i * slot : slot,
        speechInFrames: slot - 2,
        absoluteStartFrame: startFrame + 2 + i * slot,
      })),
    };
  });

  return episodeSchema.parse({
    title: "TemplateGallery",
    width: 1080,
    height: 1920,
    meta: { theme: "noir_dark" },
    speakers: [{ id: "me", name: "Anlatıcı" }, { id: "nur", name: "Nur" }],
    subtitles: { enabled: true, maxCharsPerChunk: 42 },
    scenes,
    totalDurationInFrames: SHOTS.length * GALLERY_SHOT_FRAMES,
  });
};

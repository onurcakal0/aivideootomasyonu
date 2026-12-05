/**
 * V2 senaryo desteği: tema, karakter kadrosu, yeni sahne şablonları ve
 * görsel çeşitlilik kuralları (docs/senaryo-kurallari.md).
 *
 * `meta.theme` taşıyan senaryolar V2 sayılır; eskiler bu dosyaya uğramaz.
 */
import { z } from "zod";
import { characterConfigSchema } from "../src/types/episode";
import { TURKISH_VOICES } from "./voices";

export const V2_LOCATIONS = {
  bedroom: "Bedroom",
  street: "Street",
  home_exterior: "HomeExterior",
  living_room: "LivingRoom",
  office: "Office",
  school: "School",
  transit_cafe: "TransitCafe",
  city_skyline: "CitySkyline",
  elevator: "Elevator",
  casino: "Casino",
  market_aisle: "MarketAisle",
  hospital_room: "HospitalRoom",
  park_bench: "ParkBench",
  rooftop: "Rooftop",
  interrogation_room: "InterrogationRoom",
} as const;

export const storyCharacterSchema = characterConfigSchema.extend({
  voice: z.enum(Object.keys(TURKISH_VOICES) as [keyof typeof TURKISH_VOICES]).optional(),
});
export type StoryCharacter = z.infer<typeof storyCharacterSchema>;

type Json = Record<string, unknown>;

const isObject = (value: unknown): value is Json =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * Senaryodaki kısa yazımı motor biçimine çevirir: `location` adları,
 * `variant` → `locationVariant`, `characters[].id` → tam karakter tanımı.
 */
export const expandShot = (node: unknown, cast: StoryCharacter[]): unknown => {
  if (Array.isArray(node)) return node.map((item) => expandShot(item, cast));
  if (!isObject(node)) return node;

  const out: Json = {};
  for (const [key, value] of Object.entries(node)) {
    if (key === "location" && typeof value === "string") {
      const mapped = V2_LOCATIONS[value as keyof typeof V2_LOCATIONS];
      if (!mapped) throw new Error(`Bilinmeyen mekân: "${value}"`);
      out["location"] = mapped;
    } else if (key === "variant" && "location" in node) {
      out["locationVariant"] = value;
    } else if (key === "characters" && Array.isArray(value)) {
      out[key] = value.map((entry) => {
        if (!isObject(entry) || "config" in entry) return entry;
        const { id, ...placement } = entry;
        const found = cast.find((c) => c.id === id);
        if (!found) throw new Error(`Kadroda olmayan karakter: "${String(id)}"`);
        const { voice: _voice, ...config } = found;
        return { config, ...placement };
      });
    } else {
      out[key] = expandShot(value, cast);
    }
  }
  return out;
};

/** `cast` sözlüğü verildiğinde ses ataması yapılmamış roller için varsayılanlar. */
const CAST_VOICES: (keyof typeof TURKISH_VOICES)[] = ["cembatur", "derin", "tugay", "semih", "zeynep"];

/**
 * İkinci V2 yazımı (`cast`, `castId`, `comicPanels`, `artifact`,
 * `splitContrast`) → içe aktarıcının temel V2 biçimi.
 */
export const normalizeStory = (raw: unknown): unknown => {
  if (!isObject(raw) || !isObject(raw["cast"]) || !Array.isArray(raw["scenes"])) return raw;
  const characters = Object.entries(raw["cast"] as Json).map(([id, c], i) => ({
    id,
    ...(id === "protagonist" ? {} : { voice: CAST_VOICES[(i - 1 + CAST_VOICES.length) % CAST_VOICES.length] }),
    ...(c as Json),
  }));

  const people = (list: unknown, opacity?: unknown): unknown =>
    Array.isArray(list)
      ? list.map((entry) => {
          if (!isObject(entry) || !("castId" in entry)) return entry;
          const { castId, ...rest } = entry;
          return { id: castId, ...rest, ...(castId === "protagonist" && opacity !== undefined ? { opacity } : {}) };
        })
      : list;

  const scenes = (raw["scenes"] as Json[]).map((scene) => {
    const v: Json = { ...(scene["visualData"] as Json) };
    const opacity = v["characterOpacity"];
    if (v["characters"]) v["characters"] = people(v["characters"], opacity);
    if (v["uiStyle"] === "none") delete v["uiStyle"];
    if (isObject(v["floatingUi"]) && v["floatingUi"]["type"] === "price_tag") {
      v["floatingUi"] = { ...v["floatingUi"], type: "stat" };
    }
    if (Array.isArray(v["comicPanels"])) {
      delete v["location"];
      delete v["characters"];
      v["panels"] = (v["comicPanels"] as Json[]).map((p) => ({ ...p, ...(p["characters"] ? { characters: people(p["characters"]) } : {}) }));
      delete v["comicPanels"];
    }
    if (isObject(v["artifact"])) {
      const { header, lines, highlightText, ...rest } = v["artifact"];
      Object.assign(v, rest, { title: header, body: lines, highlight: highlightText });
      delete v["artifact"];
      delete v["location"];
    }
    if (isObject(v["cctvOverlay"])) {
      const { cameraCode, timestamp, alertTag } = v["cctvOverlay"];
      Object.assign(v, { cameraCode, startClock: timestamp, annotation: alertTag });
      delete v["cctvOverlay"];
    }
    if (isObject(v["splitContrast"])) {
      const s = v["splitContrast"];
      for (const side of ["top", "bottom"] as const) {
        v[side] = {
          label: s[`${side}Label`],
          location: s[`${side}Location`],
          timeOfDay: v["timeOfDay"],
          characters: people(s[`${side}Characters`] ?? [], opacity),
          ...(s[`${side}Badge`] ? { badge: s[`${side}Badge`] } : {}),
        };
      }
      delete v["splitContrast"];
      delete v["location"];
      delete v["characters"];
    }
    return { ...scene, visualData: v };
  });

  const { cast: _cast, ...rest } = raw;
  return { ...rest, characters, scenes };
};

type RuleInput = {
  characters: StoryCharacter[];
  scenes: { id: string; sceneType: string; visualData: Json }[];
};

/** Zorunlu görsel çeşitlilik kuralları; ihlalleri okunur cümleler olarak döndürür. */
export const checkVariety = ({ characters, scenes }: RuleInput): string[] => {
  const problems: string[] = [];

  const phones = scenes.filter((s) => s.sceneType === "PhoneChatScene").length;
  if (phones > 1) problems.push(`PhoneChatScene en fazla 1 sahnede kullanılabilir (şu an ${phones}).`);

  const kinds = new Set(scenes.map((s) => s.sceneType));
  if (kinds.size < 4) problems.push(`En az 4 farklı sahne tipi gerekli (şu an ${kinds.size}).`);

  const looks = new Set(
    characters.map((c) => [c.silhouette, c.skinTone, c.hairStyle, c.hairColor, c.outfit, c.outfitColor, c.accessory].join("|")),
  );
  if (looks.size < 2) problems.push("`characters` içinde en az 2 farklı görünümlü karakter gerekli.");

  const castSizes = (node: unknown): number[] => {
    if (Array.isArray(node)) return node.flatMap(castSizes);
    if (!isObject(node)) return [];
    return Object.entries(node).flatMap(([key, value]) =>
      key === "characters" && Array.isArray(value) ? [value.length] : castSizes(value),
    );
  };
  if (!scenes.some((s) => castSizes(s.visualData).some((n) => n >= 2))) {
    problems.push("En az bir sahnede iki karakter aynı karede etkileşmeli.");
  }
  return problems;
};

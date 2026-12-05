/**
 * Bölüm dosyasından yayın bilgisi çıkarır. Hem senaryo biçimini
 * (`meta.seriesName`) hem motorun `episode.json` biçimini okur.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { episodeSchema, youtubeSchema, type YoutubeMeta } from "../src/types/episode";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export type EpisodeInfo = {
  file: string;
  isStory: boolean;
  seriesName: string;
  episodeNumber: number;
  episodeTitle: string;
  recap: string[];
  firstLine: string;
  lastSceneText: string;
  youtube?: YoutubeMeta | undefined;
  /** Dosya adlarının kökü: "24-saat_ep3". */
  base: string;
};

const asciiSlug = (text: string): string =>
  text
    .toLocaleLowerCase("tr-TR")
    .replace(/ı/g, "i")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "episode";

const sceneList = z.array(z.looseObject({ lines: z.array(z.looseObject({ text: z.string(), silent: z.boolean().optional() })) })).min(1);

const storySchema = z.looseObject({
  meta: z.looseObject({ seriesName: z.string(), episodeNumber: z.number().int().positive(), title: z.string() }),
  storyMemory: z.looseObject({ keyEventsSoFar: z.array(z.string()).optional() }).optional(),
  youtube: youtubeSchema.optional(),
  scenes: sceneList,
});

export const readEpisodeInfo = (input: string): EpisodeInfo => {
  const file = path.resolve(ROOT, input);
  if (!fs.existsSync(file)) throw new Error(`Bölüm dosyası bulunamadı: ${input}`);
  const raw = JSON.parse(fs.readFileSync(file, "utf8")) as { meta?: { seriesName?: unknown } };

  const spoken = (scenes: z.infer<typeof sceneList>) => {
    const text = (s: (typeof scenes)[number]) => s.lines.filter((l) => !l.silent).map((l) => l.text).join(" ");
    return { firstLine: scenes[0]?.lines.find((l) => !l.silent)?.text ?? "", lastSceneText: text(scenes[scenes.length - 1]!) };
  };

  if (typeof raw.meta?.seriesName === "string") {
    const story = storySchema.parse(raw);
    return {
      file,
      isStory: true,
      seriesName: story.meta.seriesName,
      episodeNumber: story.meta.episodeNumber,
      episodeTitle: story.meta.title,
      recap: story.storyMemory?.keyEventsSoFar ?? [],
      youtube: story.youtube,
      base: `${asciiSlug(story.meta.seriesName)}_ep${story.meta.episodeNumber}`,
      ...spoken(story.scenes),
    };
  }

  const episode = episodeSchema.parse(raw);
  // `series` alanı olmayan eski dosyalarda başlık "SERİ #3 — Ad" biçimindedir
  const match = /^(.*?) #(\d+) — (.*)$/.exec(episode.title);
  const seriesName = episode.series?.name ?? match?.[1] ?? episode.title;
  const episodeNumber = episode.series?.episodeNumber ?? Number(match?.[2] ?? 1);
  const numbered = Boolean(episode.series ?? match);
  return {
    file,
    isStory: false,
    seriesName,
    episodeNumber,
    episodeTitle: episode.series?.episodeTitle ?? match?.[3] ?? episode.title,
    recap: episode.series?.recap ?? [],
    youtube: episode.youtube,
    base: numbered ? `${asciiSlug(seriesName)}_ep${episodeNumber}` : asciiSlug(episode.slug),
    ...spoken(sceneList.parse(episode.scenes)),
  };
};

const clean = (text: string) => text.replace(/[<>]/g, "").trim();

const truncate = (text: string, max: number) =>
  text.length <= max ? text : `${text.slice(0, max - 1).replace(/\s+\S*$/, "")}…`;

/** Son sahnenin kapanış sorusu; soru yoksa son cümle. */
const closingQuestion = (text: string): string => {
  const sentences = text.match(/[^.!?…]+[.!?…]+/g)?.map((s) => s.trim()) ?? [text.trim()];
  return [...sentences].reverse().find((s) => s.endsWith("?")) ?? sentences[sentences.length - 1] ?? "";
};

const hashtag = (text: string) =>
  `#${text.split(/\s+/).map((w) => w.charAt(0).toLocaleUpperCase("tr-TR") + w.slice(1).toLocaleLowerCase("tr-TR")).join("").replace(/[^\p{L}\p{N}]/gu, "")}`;

const generate = (info: EpisodeInfo): YoutubeMeta => {
  // seri bilgisi olmayan tekil videoda ad iki kez yazılmaz
  const single = info.episodeTitle === info.seriesName;
  const suffix = single ? " #Shorts" : ` | ${info.seriesName} Bölüm ${info.episodeNumber} #Shorts`;
  const question = closingQuestion(info.lastSceneText);
  const series = info.seriesName.toLocaleLowerCase("tr-TR");
  return {
    title: `${truncate(info.episodeTitle, 100 - suffix.length)}${suffix}`,
    description: [
      info.firstLine,
      question,
      "",
      single ? info.seriesName : `${info.seriesName} · Bölüm ${info.episodeNumber}: ${info.episodeTitle}`,
      ...info.recap.slice(-2).map((r) => `• ${r}`),
      "",
      "Sen olsan ne yapardın? Yorumlara yaz!",
      "",
      "(Bu içerik özgün kurgudur.)",
      `#Shorts ${hashtag(info.seriesName)} #AnimasyonHikaye #KısaHikaye`,
    ].join("\n"),
    tags: [
      series,
      ...(single ? [] : [`${series} bölüm ${info.episodeNumber}`, info.episodeTitle.toLocaleLowerCase("tr-TR")]),
      "shorts",
      "shorts hikaye",
      "animasyon hikaye",
      "türkçe animasyon",
      "kısa hikaye",
      "kısa gerilim",
      "ne olurdu",
      "interaktif hikaye",
    ],
    pinnedComment: question ? `${question} Cevabını yaz, nedenini de söyle.` : "Sen olsan ne yapardın?",
  };
};

/** Dosyada `youtube` varsa doğrular ve tamamlar, yoksa üretir. */
export const buildYoutubeMeta = (info: EpisodeInfo): { meta: YoutubeMeta; source: "dosya" | "otomatik"; warnings: string[] } => {
  const warnings: string[] = [];
  const base = info.youtube ?? generate(info);
  let title = clean(base.title);
  let description = clean(base.description);

  if (!/#shorts/i.test(description)) {
    description = `${description}\n#Shorts`;
    warnings.push("Açıklamada #Shorts yoktu, eklendi.");
  }
  if (!/#shorts/i.test(title)) {
    if (title.length + 8 <= 100) title = `${title} #Shorts`;
    else warnings.push("Başlığa #Shorts sığmadı.");
  }

  // YouTube etiket sınırı toplam 500 karakter; boşluklu etiket tırnakla sayılır
  const tags: string[] = [];
  let used = 0;
  for (const tag of [...new Set(base.tags.map(clean).filter(Boolean))]) {
    used += tag.length + (tag.includes(" ") ? 2 : 0) + 1;
    if (used > 500) {
      warnings.push("Etiketler 500 karakteri aştı, fazlası atıldı.");
      break;
    }
    tags.push(tag);
  }
  if (tags.length < 8 || tags.length > 15) warnings.push(`Etiket sayısı ${tags.length}; önerilen 8–15.`);

  const meta = youtubeSchema.parse({
    ...base,
    title,
    description,
    tags,
    categoryId: base.categoryId ?? (process.env.YT_CATEGORY_ID?.trim() || "24"),
  });
  return { meta, source: info.youtube ? "dosya" : "otomatik", warnings };
};

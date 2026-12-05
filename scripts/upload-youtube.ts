/**
 * YouTube Shorts yükleyici.
 *
 *   npm run yt:dry    -- --episode data/24saat-ep3.story.json --video out/24saat-ep3.mp4
 *   npm run yt:upload -- --episode ... --video ... [--privacy unlisted] [--schedule 2026-12-10T18:00:00+03:00] [--force]
 *   npm run yt:comment          gizliyken atılamayan ilk yorumları gönderir
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import "dotenv/config";
import { google, type youtube_v3 } from "googleapis";
import { buildYoutubeMeta, readEpisodeInfo, ROOT } from "./youtube-meta";
import { authorizedClient, findUpload, readHistory, writeHistory } from "./yt-common";
import { resolvePublishing } from "./yt-options";

const { values } = parseArgs({
  options: {
    episode: { type: "string", default: "data/episode.json" },
    video: { type: "string" },
    privacy: { type: "string" },
    schedule: { type: "string" },
    "dry-run": { type: "boolean", default: false },
    force: { type: "boolean", default: false },
    "comment-pending": { type: "boolean", default: false },
  },
});

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

type Probe = { width: number; height: number; seconds: number };

const probe = (video: string): Probe => {
  const args = ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height:format=duration", "-of", "json", video];
  let out: string;
  try {
    out = execFileSync("ffprobe", args, { encoding: "utf8" });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    // sistemde ffprobe yoksa Remotion'ın içindeki kullanılır
    out = execFileSync("npx", ["remotion", "ffprobe", ...args], { encoding: "utf8", cwd: ROOT });
  }
  const data = JSON.parse(out) as { streams: { width: number; height: number }[]; format: { duration: string } };
  const stream = data.streams[0];
  if (!stream) throw new Error("Dosyada video akışı yok.");
  return { width: stream.width, height: stream.height, seconds: Number(data.format.duration) };
};

const shortsWarnings = ({ width, height, seconds }: Probe): string[] => [
  ...(Math.abs(width / height - 9 / 16) > 0.01 ? [`Video 9:16 dikey değil (${width}×${height}).`] : []),
  ...(seconds >= 60 ? [`Video 60 saniyeden uzun (${seconds.toFixed(1)} sn).`] : []),
];

const postComment = (youtube: youtube_v3.Youtube, videoId: string, text: string) =>
  youtube.commentThreads.insert({
    part: ["snippet"],
    requestBody: { snippet: { videoId, topLevelComment: { snippet: { textOriginal: text } } } },
  });

const commentPending = async () => {
  const history = readHistory();
  if (!history.some((e) => e.pendingComment)) return console.log("Bekleyen yorum yok.");
  const youtube = google.youtube({ version: "v3", auth: authorizedClient() });
  for (const entry of history) {
    if (!entry.pendingComment) continue;
    try {
      const found = await youtube.videos.list({ part: ["status"], id: [entry.videoId] });
      const privacy = found.data.items?.[0]?.status?.privacyStatus;
      if (!privacy || privacy === "private") {
        console.log(`– ${entry.url}: video ${privacy ? "hâlâ gizli" : "bulunamadı"}, yorum bekliyor.`);
        continue;
      }
      await postComment(youtube, entry.videoId, entry.pendingComment);
      delete entry.pendingComment;
      entry.privacy = privacy;
      writeHistory(history);
      console.log(`✓ ${entry.url}: ilk yorum atıldı.`);
    } catch (error) {
      console.log(`✗ ${entry.url}: ${message(error)}`);
      process.exitCode = 1;
    }
  }
};

const main = async () => {
  if (values["comment-pending"]) return commentPending();

  const info = readEpisodeInfo(values.episode);
  const { meta, source, warnings } = buildYoutubeMeta(info);
  const { privacy, publishAt } = resolvePublishing(values.privacy, values.schedule);
  const video = path.resolve(ROOT, values.video ?? path.join("out", `${info.base}.mp4`));
  const exists = fs.existsSync(video);
  const media = exists ? probe(video) : undefined;
  if (media) warnings.push(...shortsWarnings(media));

  console.log(`\nBölüm      : ${info.seriesName} #${info.episodeNumber} (${path.relative(ROOT, info.file)})`);
  console.log(`Video      : ${path.relative(ROOT, video)}${media ? ` · ${media.width}×${media.height} · ${media.seconds.toFixed(1)} sn` : " · BULUNAMADI"}`);
  console.log(`Gizlilik   : ${privacy}${publishAt ? ` · yayın ${publishAt}` : ""}`);
  console.log(`Metadata   : ${source} · kategori ${meta.categoryId}`);
  console.log(`\nBAŞLIK (${meta.title.length}/100)\n${meta.title}`);
  console.log(`\nAÇIKLAMA\n${meta.description}`);
  console.log(`\nETİKETLER (${meta.tags.length})\n${meta.tags.join(", ")}`);
  console.log(`\nİLK YORUM\n${meta.pinnedComment ?? "(yok)"}\n`);
  for (const w of warnings) console.log(`! ${w}`);

  const previous = findUpload(info.seriesName, info.episodeNumber);
  if (previous) console.log(`! Bu bölüm daha önce yüklendi: ${previous.url}`);

  if (values["dry-run"]) return console.log("\nDry-run: hiçbir şey yüklenmedi.");
  if (previous && !values.force) throw new Error("Mükerrer yükleme engellendi. Bilerek tekrar yüklemek için --force.");
  if (!media) throw new Error(`Video bulunamadı: ${video}. --video ile yolu ver.`);

  const youtube = google.youtube({ version: "v3", auth: authorizedClient() });
  const size = fs.statSync(video).size;
  const response = await youtube.videos.insert(
    {
      part: ["snippet", "status"],
      requestBody: {
        snippet: {
          title: meta.title,
          description: meta.description,
          tags: meta.tags,
          categoryId: meta.categoryId ?? "24",
          defaultLanguage: "tr",
          defaultAudioLanguage: "tr",
        },
        status: {
          privacyStatus: privacy,
          ...(publishAt ? { publishAt } : {}),
          selfDeclaredMadeForKids: false,
          containsSyntheticMedia: true,
        },
      },
      media: { body: fs.createReadStream(video) },
    },
    {
      onUploadProgress: (event: { bytesRead: number }) => {
        const percent = Math.min(100, Math.round((100 * event.bytesRead) / size));
        const filled = Math.round(percent / 4);
        process.stdout.write(`\rYükleniyor [${"█".repeat(filled)}${" ".repeat(25 - filled)}] %${percent}`);
      },
    },
  );
  process.stdout.write("\n");

  const videoId = response.data.id;
  if (!videoId) throw new Error("YouTube video kimliği döndürmedi.");
  const actual = response.data.status?.privacyStatus ?? privacy;
  const url = `https://youtube.com/shorts/${videoId}`;

  // geçmiş yorumdan önce yazılır: yorum başarısız olsa da mükerrer yükleme olmaz
  const history = readHistory();
  const entry = {
    seriesName: info.seriesName,
    episodeNumber: info.episodeNumber,
    title: meta.title,
    videoId,
    url,
    uploadedAt: new Date().toISOString(),
    privacy: actual,
    ...(meta.pinnedComment ? { pendingComment: meta.pinnedComment } : {}),
  };
  writeHistory([...history, entry]);

  console.log(`✓ Yüklendi: ${url}`);
  if (actual !== privacy) console.log(`! İstenen gizlilik "${privacy}", YouTube "${actual}" yaptı.`);

  if (!meta.pinnedComment) return;
  if (actual === "private") {
    console.log("! Gizli videoya yorum atılamaz. Videoyu yayınladıktan sonra: npm run yt:comment");
    return;
  }
  try {
    await postComment(youtube, videoId, meta.pinnedComment);
    const { pendingComment: _done, ...posted } = entry;
    writeHistory([...history, posted]);
    console.log("✓ İlk yorum atıldı. Sabitlemek için YouTube'da elle \"Sabitle\" de.");
  } catch (error) {
    console.log(`! Yorum atılamadı (${message(error)}). Sonra: npm run yt:comment`);
  }
};

main().catch((error: unknown) => {
  const text = message(error);
  console.error(`\n✗ ${text}${text.includes("invalid_grant") ? "\n  Oturum geçersiz. Yeniden: npm run yt:auth" : ""}\n`);
  process.exit(1);
});

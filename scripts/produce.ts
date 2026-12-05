/**
 * Tek komutluk boru hattı: doğrula → seslendir → render → (isteğe bağlı) yükle.
 *
 *   npm run produce         -- --episode data/24saat-ep3.story.json
 *   npm run produce:publish -- --episode data/24saat-ep3.story.json
 *   npm run produce         -- --episode ... --mock     kredi harcamadan sessiz deneme
 *
 * `--episode` hem senaryo JSON'unu hem motorun episode.json biçimini kabul eder.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import "dotenv/config";
import { episodeSchema } from "../src/types/episode";
import { buildYoutubeMeta, readEpisodeInfo, ROOT } from "./youtube-meta";
import { authorizedClient, findUpload } from "./yt-common";
import { resolvePublishing } from "./yt-options";

const { values } = parseArgs({
  options: {
    episode: { type: "string", default: "data/episode.json" },
    upload: { type: "boolean", default: false },
    mock: { type: "boolean", default: false },
    force: { type: "boolean", default: false },
    privacy: { type: "string" },
    schedule: { type: "string" },
  },
});

const run = (command: string, args: string[]) => execFileSync(command, args, { cwd: ROOT, stdio: "inherit" });
const script = (name: string, args: string[]) => run("npx", ["tsx", path.join("scripts", name), ...args]);
const step = (n: number, label: string) => console.log(`\n━━ ${n}. ${label}`);

const main = () => {
  step(1, "Bölüm doğrulanıyor");
  const info = readEpisodeInfo(values.episode);
  buildYoutubeMeta(info);
  // yükleme hataları kredi ve render süresi harcanmadan önce yakalansın
  if (values.upload) {
    if (values.mock) throw new Error("--mock sessiz video üretir; --upload ile birlikte kullanılamaz.");
    resolvePublishing(values.privacy, values.schedule);
    authorizedClient();
    const previous = findUpload(info.seriesName, info.episodeNumber);
    if (previous && !values.force) throw new Error(`Bu bölüm zaten yüklü: ${previous.url} (tekrar için --force)`);
  }
  if (!values.mock && !process.env.ELEVENLABS_API_KEY?.trim()) {
    throw new Error(".env içinde ELEVENLABS_API_KEY yok. Sessiz deneme için --mock.");
  }

  const base = values.mock ? `${info.base}_mock` : info.base;
  const work = path.join("data", "produced");
  fs.mkdirSync(path.join(ROOT, work), { recursive: true });
  let source = info.file;
  if (info.isStory) {
    source = path.join(ROOT, work, `${base}.json`);
    if (source === info.file) throw new Error("Senaryo dosyası data/produced/ dışında olmalı.");
    script("import-reel.ts", [info.file, source]);
  }
  episodeSchema.parse(JSON.parse(fs.readFileSync(source, "utf8")));

  step(2, values.mock ? "Sessiz zamanlama (mock)" : "Seslendirme ve zamanlama");
  const timed = path.join(work, `${base}.timed.json`);
  script("build-audio.ts", ["--in", source, "--out", timed, ...(values.mock ? ["--mock"] : [])]);

  step(3, "Render");
  const props = path.join(work, `${base}.props.json`);
  const episode = episodeSchema.parse(JSON.parse(fs.readFileSync(path.join(ROOT, timed), "utf8")));
  fs.writeFileSync(path.join(ROOT, props), JSON.stringify({ episode }));
  const video = path.join("out", `${base}.mp4`);
  run("npx", ["remotion", "render", "Produce", video, `--props=${props}`, "--codec=h264", "--crf=18"]);
  console.log(`\n✓ ${video}`);

  if (!values.upload) {
    console.log(`Önizleme: npm run yt:dry -- --episode ${values.episode} --video ${video}`);
    return;
  }
  step(4, "YouTube yüklemesi");
  script("upload-youtube.ts", [
    "--episode", info.file,
    "--video", video,
    ...(values.privacy ? ["--privacy", values.privacy] : []),
    ...(values.schedule ? ["--schedule", values.schedule] : []),
    ...(values.force ? ["--force"] : []),
  ]);
};

try {
  main();
} catch (error) {
  console.error(`\n✗ produce başarısız: ${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
}

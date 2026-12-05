/** OAuth istemcisi ve yükleme geçmişi; yt-auth, upload-youtube ve produce paylaşır. */
import fs from "node:fs";
import path from "node:path";
import { google } from "googleapis";
import { z } from "zod";
import { ROOT } from "./youtube-meta";

export const CLIENT_FILE = path.join(ROOT, "client_secret.json");
export const TOKEN_FILE = path.join(ROOT, "yt-tokens.json");
const HISTORY_FILE = path.join(ROOT, "data", "upload-history.json");
export const REDIRECT_URI = "http://localhost:3333/oauth2callback";
export const SCOPES = [
  "https://www.googleapis.com/auth/youtube.upload",
  "https://www.googleapis.com/auth/youtube.force-ssl",
];

const clientSchema = z.looseObject({ client_id: z.string(), client_secret: z.string() });

export const createClient = () => {
  if (!fs.existsSync(CLIENT_FILE)) {
    throw new Error(
      [
        "client_secret.json bulunamadı. İndirmek için:",
        "  1. https://console.cloud.google.com adresinde proje aç ve \"YouTube Data API v3\"ü etkinleştir.",
        "  2. OAuth consent screen'i doldur; Test users listesine kendi Gmail adresini ekle.",
        "  3. Credentials > Create Credentials > OAuth client ID > Application type: Desktop app.",
        `  4. JSON'u indir, adını client_secret.json yap ve ${ROOT} klasörüne koy.`,
      ].join("\n"),
    );
  }
  const file = JSON.parse(fs.readFileSync(CLIENT_FILE, "utf8")) as { installed?: unknown; web?: unknown };
  const { client_id, client_secret } = clientSchema.parse(file.installed ?? file.web);
  return new google.auth.OAuth2(client_id, client_secret, REDIRECT_URI);
};

export const saveTokens = (tokens: object) => {
  fs.writeFileSync(TOKEN_FILE, `${JSON.stringify(tokens, null, 2)}\n`, { mode: 0o600 });
  fs.chmodSync(TOKEN_FILE, 0o600);
};

/** Kayıtlı token ile istemci; yenilenen token dosyaya geri yazılır. */
export const authorizedClient = () => {
  const client = createClient();
  if (!fs.existsSync(TOKEN_FILE)) throw new Error("Henüz giriş yapılmadı. Önce: npm run yt:auth");
  const saved = JSON.parse(fs.readFileSync(TOKEN_FILE, "utf8")) as Record<string, unknown>;
  client.setCredentials(saved);
  client.on("tokens", (fresh) => saveTokens(Object.assign(saved, fresh)));
  return client;
};

const entrySchema = z.object({
  seriesName: z.string(),
  episodeNumber: z.number(),
  title: z.string(),
  videoId: z.string(),
  url: z.string(),
  uploadedAt: z.string(),
  privacy: z.string(),
  /** Video gizliyken atılamayan ilk yorum; `npm run yt:comment` gönderir. */
  pendingComment: z.string().optional(),
});
export type HistoryEntry = z.infer<typeof entrySchema>;

export const readHistory = (): HistoryEntry[] =>
  fs.existsSync(HISTORY_FILE) ? z.array(entrySchema).parse(JSON.parse(fs.readFileSync(HISTORY_FILE, "utf8"))) : [];

export const writeHistory = (entries: HistoryEntry[]) =>
  fs.writeFileSync(HISTORY_FILE, `${JSON.stringify(entries, null, 2)}\n`);

export const findUpload = (seriesName: string, episodeNumber: number) =>
  readHistory().find((e) => e.seriesName === seriesName && e.episodeNumber === episodeNumber);

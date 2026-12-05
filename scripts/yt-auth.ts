/** Tek seferlik YouTube OAuth girişi:  npm run yt:auth */
import { randomBytes } from "node:crypto";
import { execFile } from "node:child_process";
import http from "node:http";
import { createClient, REDIRECT_URI, saveTokens, SCOPES } from "./yt-common";

const main = async () => {
  const client = createClient();
  const state = randomBytes(16).toString("hex");
  const url = client.generateAuthUrl({ access_type: "offline", prompt: "consent", scope: SCOPES, state });

  const code = await new Promise<string>((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const at = new URL(req.url ?? "/", REDIRECT_URI);
      if (at.pathname !== "/oauth2callback" || at.searchParams.get("state") !== state) {
        res.writeHead(404).end();
        return;
      }
      const received = at.searchParams.get("code");
      res.writeHead(200, { "content-type": "text/plain; charset=utf-8" });
      res.end(received ? "Giriş tamam. Bu sekmeyi kapatabilirsin." : "Giriş iptal edildi.");
      clearTimeout(timer);
      server.close();
      server.closeAllConnections();
      if (received) resolve(received);
      else reject(new Error(at.searchParams.get("error") ?? "Yetki verilmedi."));
    });
    const timer = setTimeout(() => {
      server.close();
      reject(new Error("5 dakikada giriş yapılmadı."));
    }, 300_000);
    server.on("error", reject);
    server.listen(3333, "localhost", () => {
      console.log(`\nTarayıcıda aç ve izin ver:\n\n${url}\n`);
      if (process.platform === "darwin") execFile("open", [url]);
    });
  });

  const { tokens } = await client.getToken(code);
  saveTokens(tokens);
  console.log("✓ yt-tokens.json kaydedildi. Yüklemeye hazır.");
};

main().catch((error: unknown) => {
  console.error(`\n✗ ${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
});

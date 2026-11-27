// server.ts — 8.1 Custom server: Next.js + Socket.io aynı Node sürecinde.
//   Geliştirme: npm run dev    ·   Canlı: npm run build && npm start
//
// Next.js sayfaları ve Socket.io aynı porttan (3000) hizmet verir; Socket.io /socket.io yolunu kullanır.

import { createServer } from "node:http";
import next from "next";
import { attachLiveServer } from "./lib/live/socket-server";

const dev = !process.argv.includes("--production");
// Canlıda NODE_ENV=production: cookie'ler sadece HTTPS'te gönderilir (lib/auth.ts), Next optimizasyonları açılır
if (!dev) (process.env as Record<string, string>).NODE_ENV = "production";
const port = Number(process.env.PORT ?? 3000);
const hostname = process.env.HOSTNAME ?? "localhost";

const httpServer = createServer();
const app = next({ dev, hostname, port, httpServer });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  httpServer.on("request", (req, res) => {
    // Socket.io kendi isteklerini kendisi yanıtlar
    if (req.url?.startsWith("/socket.io")) return;
    void handle(req, res);
  });
  attachLiveServer(httpServer);
  httpServer.listen(port, () => {
    console.log(`> Kare64 hazır: http://${hostname}:${port} (${dev ? "geliştirme" : "canlı"})`);
  });
});

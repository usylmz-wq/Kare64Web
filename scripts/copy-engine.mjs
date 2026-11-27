// Stockfish (WebAssembly, tek iş parçacıklı "lite" sürüm) dosyalarını public/stockfish/ altına kopyalar.
// npm run dev / build öncesinde otomatik çalışır (predev / prebuild). Tarayıcıda Web Worker olarak yüklenir.
// Lisans: Stockfish GPL-3.0 — https://github.com/official-stockfish/Stockfish (analiz sayfasında belirtilir)
import { copyFileSync, mkdirSync, existsSync } from "node:fs";
import { join } from "node:path";

const src = join("node_modules", "stockfish", "bin");
const dest = join("public", "stockfish");
mkdirSync(dest, { recursive: true });
for (const f of ["stockfish-19-lite-single.js", "stockfish-19-lite-single.wasm"]) {
  if (!existsSync(join(src, f))) throw new Error(`Bulunamadı: ${join(src, f)} (npm install stockfish)`);
  copyFileSync(join(src, f), join(dest, f));
}
console.log("Stockfish motoru public/stockfish/ altına kopyalandı.");

// scripts/generate-puzzles.ts
// Geliştirme/deneme için bulmaca üretir: rastgele oyunlar oynatıp "1 hamlede mat" ve "2 hamlede mat"
// pozisyonlarını yakalar, chess.js ile doğrular ve ortak havuza (clubId = null, source = "generated") ekler.
//   npm run puzzles:generate -- --mate1 300 --mate2 100
// Gerçek kulüp için Lichess içe aktarması daha kaliteli (bkz. DEPLOY.md). Tekrar çalıştırmak güvenli.

import { createHash } from "node:crypto";
import { Chess, type Move } from "chess.js";
import { prisma } from "../lib/tenant-db";

const arg = (n: string, d: number) => { const i = process.argv.indexOf(`--${n}`); return i > -1 ? Number(process.argv[i + 1]) : d; };
const want1 = arg("mate1", 300), want2 = arg("mate2", 100);
const uci = (m: Move) => m.from + m.to + (m.promotion ?? "");

// Rastgele ama "satranç gibi" oyun: alma ve şah hamlelerini tercih et
function randomMove(c: Chess) {
  const ms = c.moves({ verbose: true });
  const good = ms.filter((m) => m.captured || m.san.includes("+"));
  const pool = good.length && Math.random() < 0.6 ? good : ms;
  return pool[Math.floor(Math.random() * pool.length)];
}

// Hızlı olsun diye aynı tahtada hamle yap → kontrol et → geri al (yeni Chess nesnesi oluşturmak pahalı)
function matingMoves(c: Chess, limit = 2) {
  const out: Move[] = [];
  for (const m of c.moves({ verbose: true })) {
    if (!m.san.includes("#")) continue; // chess.js SAN'da matı "#" ile işaretler
    out.push(m);
    if (out.length >= limit) break;
  }
  return out;
}

function mateIn1(c: Chess) {
  const mates = matingMoves(c);
  return mates.length === 1 ? mates[0] : null; // tek çözümlü olanlar
}

// Zorla 2 hamlede mat: şah çeken m1, rakibin HER cevabına mat var (1 hamlede mat yok)
function mateIn2(c: Chess) {
  if (matingMoves(c, 1).length) return null;
  const sols: { m1: Move; reply: Move; m2: Move }[] = [];
  for (const m1 of c.moves({ verbose: true }).filter((m) => m.san.includes("+"))) {
    c.move(m1);
    const replies = c.moves({ verbose: true });
    let ok = replies.length > 0 && replies.length <= 12;
    let line: { reply: Move; m2: Move } | null = null;
    for (const r of ok ? replies : []) {
      c.move(r);
      const m2 = matingMoves(c, 1)[0];
      c.undo();
      if (!m2) { ok = false; break; }
      line ??= { reply: r, m2 }; // ana varyant: ilk savunma
    }
    c.undo();
    if (ok && line) sols.push({ m1, ...line });
    if (sols.length > 1) return null; // tek ilk hamle çözümlü olsun
  }
  return sols[0] ?? null;
}

async function save(fen: string, moves: string, rating: number, themes: string[]) {
  const externalId = "gen-" + createHash("sha1").update(fen).digest("hex").slice(0, 20);
  if (await prisma.puzzle.findFirst({ where: { externalId } })) return false;
  await prisma.puzzle.create({
    data: { clubId: null, fen, moves, rating, source: "generated", externalId, themes: { create: themes.map((theme) => ({ theme })) } },
  });
  return true;
}

async function main() {
  let n1 = 0, n2 = 0, games = 0;
  while ((n1 < want1 || n2 < want2) && games < 200_000) {
    games++;
    const c = new Chess();
    for (let ply = 0; ply < 160 && !c.isGameOver(); ply++) {
      if (ply > 12 && n1 < want1) {
        const m = mateIn1(c);
        if (m) {
          // Zorluk: seçenek çokluğu ve şah çeken hamle sayısı arttıkça zor
          const checks = c.moves({ verbose: true }).filter((x) => x.san.includes("+")).length;
          const rating = Math.min(1300, 600 + checks * 60 + (m.piece === "q" ? 0 : 100) + (m.captured ? 0 : 80));
          if (await save(c.fen(), uci(m), rating, ["mate", "mateIn1", "oneMove"])) n1++;
          break;
        }
      }
      if (ply > 16 && n2 < want2) {
        const s = mateIn2(c);
        if (s) {
          const rating = 1200 + (s.m1.captured ? 0 : 150) + (s.m1.san.includes("+") ? 0 : 200);
          if (await save(c.fen(), [s.m1, s.reply, s.m2].map(uci).join(" "), rating, ["mate", "mateIn2", "short"])) n2++;
          break;
        }
      }
      c.move(randomMove(c));
    }
    if (games % 500 === 0) process.stdout.write(`\r${games} oyun · 1 hamlede mat: ${n1}/${want1} · 2 hamlede mat: ${n2}/${want2}`);
  }
  console.log(`\nBitti: ${games} oyun · eklenen 1 hamlede mat: ${n1}, 2 hamlede mat: ${n2}`);
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());

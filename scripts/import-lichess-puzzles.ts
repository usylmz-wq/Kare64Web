// scripts/import-lichess-puzzles.ts
// 7.3 Lichess bulmaca veritabanından seçilen bir kısmı ortak havuza (clubId = null) aktarır.
//
// 1) https://database.lichess.org/#puzzles adresinden lichess_db_puzzle.csv.zst indir ve aç (zstd -d)
// 2) npm run puzzles:import -- --file lichess_db_puzzle.csv --limit 5000 --min 600 --max 2000
//    Diğer seçenekler: --themes fork,pin (en az biri olsun)  --popularity 80 (en az)
//
// Tekrar çalıştırmak güvenli: aynı PuzzleId (externalId) zaten varsa atlanır.

import { createReadStream } from "node:fs";
import { createInterface } from "node:readline";
import { prisma } from "../lib/tenant-db";
import { validatePuzzle } from "../lib/puzzle-logic";

function arg(name: string, def?: string) {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : def;
}

const file = arg("file");
const limit = Number(arg("limit", "5000"));
const minRating = Number(arg("min", "0"));
const maxRating = Number(arg("max", "4000"));
const minPopularity = Number(arg("popularity", "-100"));
const wantThemes = (arg("themes") ?? "").split(",").filter(Boolean);
const BATCH = 200;

type Row = { externalId: string; fen: string; moves: string; rating: number; themes: string[] };

async function flush(batch: Row[]) {
  if (batch.length === 0) return 0;
  // Zaten var olanları ele (filtered unique index externalId üzerinde)
  const existing = await prisma.puzzle.findMany({
    where: { externalId: { in: batch.map((b) => b.externalId) } },
    select: { externalId: true },
  });
  const skip = new Set(existing.map((e) => e.externalId));
  const fresh = batch.filter((b) => !skip.has(b.externalId));
  await prisma.$transaction(
    fresh.map((b) =>
      prisma.puzzle.create({
        data: {
          clubId: null, source: "lichess", externalId: b.externalId, fen: b.fen, moves: b.moves, rating: b.rating,
          themes: { create: b.themes.map((theme) => ({ theme })) },
        },
      }),
    ),
  );
  return fresh.length;
}

async function main() {
  if (!file) {
    console.error("Kullanım: npm run puzzles:import -- --file lichess_db_puzzle.csv [--limit 5000] [--min 600] [--max 2000] [--themes fork,pin]");
    process.exit(1);
  }
  const rl = createInterface({ input: createReadStream(file, "utf8"), crlfDelay: Infinity });
  let header = true, read = 0, matched = 0, invalid = 0, inserted = 0;
  let batch: Row[] = [];

  for await (const line of rl) {
    if (header) { header = false; if (line.startsWith("PuzzleId")) continue; }
    if (!line.trim()) continue;
    read++;
    // PuzzleId,FEN,Moves,Rating,RatingDeviation,Popularity,NbPlays,Themes,GameUrl,OpeningTags
    const [id, fen, moves, rating, , popularity, , themes] = line.split(",");
    const r = Number(rating);
    const t = (themes ?? "").split(" ").filter(Boolean).slice(0, 15);
    if (!(r >= minRating && r <= maxRating) || Number(popularity) < minPopularity) continue;
    if (wantThemes.length && !wantThemes.some((w) => t.includes(w))) continue;
    if (!id || id.length > 50 || validatePuzzle(fen, moves, "lichess")) { invalid++; continue; }

    matched++;
    batch.push({ externalId: id, fen, moves, rating: r, themes: t });
    if (batch.length >= BATCH) { inserted += await flush(batch); batch = []; }
    if (matched >= limit) break;
  }
  inserted += await flush(batch);
  rl.close();
  console.log(`Okunan: ${read} · Uyan: ${matched} · Geçersiz: ${invalid} · Eklenen: ${inserted} (kalanı zaten vardı)`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());

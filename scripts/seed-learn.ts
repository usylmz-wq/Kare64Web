// scripts/seed-learn.ts — 13.3 Öğrenme yolu temel içeriği (clubId = null, tüm kulüpler görür)
//   npm run learn:seed
// Her seviye eklenmeden önce validateLevel ile doğrulanır. Var olan dünya (slug) atlanır →
// tekrar çalıştırmak güvenli ve öğrencilerin ilerlemesi silinmez.

import { prisma } from "../lib/tenant-db";
import { LevelType, validateLevel, reachPar, type LevelData, type ReachTargetData } from "../lib/learn/types";

type L = { stage: number; title: string; type: string; data: LevelData; timeLimitSec?: number };
type W = { slug: string; icon: string; title: string; description: string; levels: L[] };
const K = "4k3"; // siyah şah e8 (taşlar yasal pozisyonda dursun diye)

const WORLDS: W[] = [
  {
    slug: "tahtayla-tanis", icon: "🔲", title: "Tahtayla Tanış", description: "Kareleri ve koordinatları öğren: harfler sütun, rakamlar sıra.",
    levels: [
      { stage: 1, title: "Birinci sıra", type: LevelType.FIND_SQUARE, data: { rounds: 5, ranks: "1", showCoords: true } },
      { stage: 1, title: "e sütunu", type: LevelType.FIND_SQUARE, data: { rounds: 5, files: "e", showCoords: true } },
      { stage: 2, title: "Ortadaki kareler", type: LevelType.FIND_SQUARE, data: { rounds: 8, files: "cdef", ranks: "3456", showCoords: true } },
      { stage: 2, title: "Bütün tahta", type: LevelType.FIND_SQUARE, data: { rounds: 10, showCoords: true } },
      { stage: 3, title: "Koordinatsız", type: LevelType.FIND_SQUARE, data: { rounds: 10, showCoords: false } },
      { stage: 4, title: "Hızlı tur", type: LevelType.FIND_SQUARE, data: { rounds: 15, showCoords: false }, timeLimitSec: 45 },
    ],
  },
  {
    slug: "taslar-nasil-gider", icon: "♜", title: "Taşlar Nasıl Gider", description: "Her taşın gidebileceği bütün kareleri işaretle.",
    levels: [
      { stage: 1, title: "Kale", type: LevelType.PIECE_MOVES, data: { positions: [{ fen: `${K}/8/8/8/3R4/8/8/4K3 w - - 0 1`, square: "d4" }, { fen: `${K}/8/8/8/8/8/8/R3K3 w - - 0 1`, square: "a1" }] } },
      { stage: 1, title: "Fil", type: LevelType.PIECE_MOVES, data: { positions: [{ fen: `${K}/8/8/8/3B4/8/8/4K3 w - - 0 1`, square: "d4" }, { fen: `${K}/8/8/8/8/8/8/2B1K3 w - - 0 1`, square: "c1" }] } },
      { stage: 2, title: "Vezir", type: LevelType.PIECE_MOVES, data: { positions: [{ fen: `${K}/8/8/8/3Q4/8/8/4K3 w - - 0 1`, square: "d4" }] } },
      { stage: 2, title: "Şah", type: LevelType.PIECE_MOVES, data: { positions: [{ fen: `${K}/8/8/8/3K4/8/8/8 w - - 0 1`, square: "d4" }] } },
      { stage: 3, title: "At", type: LevelType.PIECE_MOVES, data: { positions: [{ fen: `${K}/8/8/8/3N4/8/8/4K3 w - - 0 1`, square: "d4" }, { fen: `${K}/8/8/8/8/8/8/N3K3 w - - 0 1`, square: "a1" }] } },
      { stage: 3, title: "Piyon", type: LevelType.PIECE_MOVES, data: { positions: [{ fen: `${K}/8/8/8/8/8/3P4/4K3 w - - 0 1`, square: "d2" }, { fen: `${K}/8/8/2p1p3/3P4/8/8/4K3 w - - 0 1`, square: "d4" }] } },
      { stage: 4, title: "Engelli yollar", type: LevelType.PIECE_MOVES, data: { positions: [{ fen: `${K}/8/8/3p4/8/8/3R4/4K3 w - - 0 1`, square: "d2" }, { fen: `${K}/8/5p2/8/3Q4/2P5/8/4K3 w - - 0 1`, square: "d4" }] }, timeLimitSec: 60 },
    ],
  },
  {
    slug: "hedef-avi", icon: "⭐", title: "Hedef Avı", description: "Tek taşınla bütün yıldızları topla. En az hamle = 3 yıldız!",
    levels: [
      { stage: 1, title: "Kale avı", type: LevelType.REACH_TARGET, data: { fen: `${K}/8/8/8/8/8/8/R3K3 w - - 0 1`, square: "a1", targets: ["a5", "d5"] } },
      { stage: 1, title: "Fil avı", type: LevelType.REACH_TARGET, data: { fen: `${K}/8/8/8/8/8/8/2B1K3 w - - 0 1`, square: "c1", targets: ["f4", "h6"] } },
      { stage: 2, title: "Vezir avı", type: LevelType.REACH_TARGET, data: { fen: `${K}/8/8/8/8/8/8/3QK3 w - - 0 1`, square: "d1", targets: ["a4", "h5", "b7"] } },
      { stage: 3, title: "At avı", type: LevelType.REACH_TARGET, data: { fen: `${K}/8/8/8/8/8/8/1N2K3 w - - 0 1`, square: "b1", targets: ["c3", "e4", "g5"] } },
      { stage: 3, title: "Atla köşeler", type: LevelType.REACH_TARGET, data: { fen: `${K}/8/8/8/8/8/8/N3K3 w - - 0 1`, square: "a1", targets: ["h3", "c7"] } },
      { stage: 4, title: "Duvarlı labirent", type: LevelType.REACH_TARGET, data: { fen: `${K}/8/8/2P5/8/8/2P5/R3K3 w - - 0 1`, square: "a1", targets: ["c4", "h6"] }, timeLimitSec: 60 },
    ],
  },
  {
    slug: "saldir-ve-al", icon: "⚔️", title: "Saldır ve Al", description: "Korumasız (bedava) taşı bul ve al.",
    levels: [
      { stage: 1, title: "Kale vezir alır", type: LevelType.BEST_MOVE, data: { positions: [{ fen: `${K}/8/8/3q4/8/8/3R4/4K3 w - - 0 1`, accept: "capture", prompt: "Taşı al!" }] } },
      { stage: 1, title: "Fil atı alır", type: LevelType.BEST_MOVE, data: { positions: [{ fen: `${K}/8/8/8/8/3n4/8/1B5K w - - 0 1`, accept: "capture", prompt: "Taşı al!" }] } },
      { stage: 2, title: "Hangisi bedava?", type: LevelType.BEST_MOVE, data: { positions: [{ fen: `${K}/8/2p5/3r4/n7/8/8/3QK3 w - - 0 1`, accept: "exact", moves: ["d1a4"], prompt: "Korumasız taşı al (kale piyonla korunuyor!)" }] } },
      { stage: 3, title: "Dikkatli al", type: LevelType.BEST_MOVE, data: { positions: [
        // Fil e6 piyonuyla korunuyor, h8'deki kale korumasız
        { fen: "4k2r/8/4p3/3b4/8/8/8/4K2R w - - 0 1", accept: "exact", moves: ["h1h8"], prompt: "Hangi taş korumasız?" },
        { fen: `${K}/8/p7/8/2n5/8/8/4KB2 w - - 0 1`, accept: "exact", moves: ["f1c4"], prompt: "Bedava taşı al" },
      ] } },
      { stage: 4, title: "Hızlı av", type: LevelType.BEST_MOVE, timeLimitSec: 60, data: { positions: [
        { fen: `${K}/8/8/3q4/8/8/3R4/4K3 w - - 0 1`, accept: "capture" },
        { fen: `${K}/8/8/8/8/3n4/8/1B5K w - - 0 1`, accept: "capture" },
        { fen: `${K}/8/2p5/3r4/n7/8/8/3QK3 w - - 0 1`, accept: "exact", moves: ["d1a4"] },
      ] } },
    ],
  },
  {
    slug: "sah-ve-mat", icon: "♚", title: "Şah ve Mat", description: "Şah çekmeyi ve mat etmeyi öğren.",
    levels: [
      { stage: 1, title: "Şah çek: kale", type: LevelType.BEST_MOVE, data: { positions: [{ fen: `${K}/8/8/8/8/8/8/R3K3 w - - 0 1`, accept: "check", prompt: "Siyah şaha şah çek!" }] } },
      { stage: 1, title: "Şah çek: vezir", type: LevelType.BEST_MOVE, data: { positions: [{ fen: `${K}/8/8/8/8/8/8/3QK3 w - - 0 1`, accept: "check", prompt: "Siyah şaha şah çek!" }] } },
      { stage: 2, title: "Arka sıra matı", type: LevelType.BEST_MOVE, data: { positions: [{ fen: "6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1", accept: "mate", prompt: "1 hamlede mat et!" }] } },
      { stage: 2, title: "Vezirle mat", type: LevelType.BEST_MOVE, data: { positions: [{ fen: "7k/8/6K1/8/8/8/Q7/8 w - - 0 1", accept: "mate", prompt: "1 hamlede mat et!" }] } },
      { stage: 3, title: "Mat mı şah mı?", type: LevelType.BEST_MOVE, data: { positions: [{ fen: "6k1/5ppp/8/8/8/8/1Q3PPP/6K1 w - - 0 1", accept: "mate", prompt: "Sadece şah çekmek yetmez: mat et!" }] } },
      { stage: 4, title: "Mat turu", type: LevelType.BEST_MOVE, timeLimitSec: 90, data: { positions: [
        { fen: "6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1", accept: "mate" },
        { fen: "7k/8/6K1/8/8/8/Q7/8 w - - 0 1", accept: "mate" },
        { fen: "6k1/5ppp/8/8/8/8/1Q3PPP/6K1 w - - 0 1", accept: "mate" },
      ] } },
    ],
  },
];

async function main() {
  let worlds = 0, levels = 0;
  for (const [wi, w] of WORLDS.entries()) {
    // Önce hepsini doğrula: tek seviye bozuksa dünya hiç eklenmez
    for (const l of w.levels) {
      const err = validateLevel(l.type, l.data);
      if (err) throw new Error(`${w.title} / ${l.title}: ${err}`);
      if (l.type === LevelType.REACH_TARGET) (l.data as ReachTargetData).par = reachPar(l.data as ReachTargetData)!;
    }
    if (await prisma.learnWorld.findFirst({ where: { clubId: null, slug: w.slug } })) continue;
    const counters: Record<number, number> = {};
    await prisma.learnWorld.create({
      data: {
        clubId: null, slug: w.slug, order: wi + 1, title: w.title, description: w.description, icon: w.icon,
        levels: { create: w.levels.map((l) => ({ stage: l.stage, order: (counters[l.stage] = (counters[l.stage] ?? 0) + 1), type: l.type, title: l.title, data: JSON.stringify(l.data), timeLimitSec: l.timeLimitSec ?? null })) },
      },
    });
    worlds++;
    levels += w.levels.length;
  }
  console.log(`Öğrenme yolu: ${worlds} dünya, ${levels} seviye eklendi (var olanlar atlandı).`);
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());

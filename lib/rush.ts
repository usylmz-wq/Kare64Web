// lib/rush.ts — 12.2 Bulmaca Yarışı (süreye karşı) + 12.3 Düello için ortak bulmaca seçimi.
// Sunucu otoritedir: süreyi sunucu tutar, sadece o an gösterilen bulmacanın cevabı kabul edilir,
// cevap chess.js ile yeniden oynatılarak doğrulanır.

import { prisma, dbForClub } from "./tenant-db";
import { PuzzleRunMode } from "./constants";
import { verifySolution } from "./puzzle-logic";
import { poolWhere } from "./puzzles";

export const RUSH_SECONDS: Record<string, number> = { RUSH3: 180, RUSH5: 300 };
export const MAX_MISTAKES = 3;
const GRACE_MS = 3000; // ağ gecikmesi payı
export const START_RATING = 600;
export const STEP = 60; // her doğru cevapta hedef zorluk artışı

export type PublicPuzzle = { id: string; fen: string; moves: string; source: string | null; rating: number };

// Hedef zorluğa en yakın, bu koşuda görülmemiş rastgele bulmaca
export async function pickPuzzle(clubId: string, target: number, exclude: string[]): Promise<PublicPuzzle | null> {
  for (const spread of [100, 250, 500, 4000]) {
    const where = { AND: [poolWhere(clubId), { rating: { gte: target - spread, lte: target + spread } }, exclude.length ? { id: { notIn: exclude } } : {}] };
    const count = await prisma.puzzle.count({ where });
    if (count === 0) continue;
    return prisma.puzzle.findFirst({
      where,
      orderBy: { id: "asc" },
      skip: Math.floor(Math.random() * count),
      select: { id: true, fen: true, moves: true, source: true, rating: true },
    });
  }
  return null;
}

// Düello: iki oyuncuya aynı, giderek zorlaşan bulmaca dizisi
export async function pickSequence(clubId: string, n: number) {
  const out: PublicPuzzle[] = [];
  for (let i = 0; i < n; i++) {
    const p = await pickPuzzle(clubId, START_RATING + i * STEP, out.map((x) => x.id));
    if (!p) break;
    out.push(p);
  }
  return out;
}

const seenOf = (s: string) => s.split(" ").filter(Boolean);

export async function startRush(clubId: string, userId: string, mode: string) {
  if (!(mode in RUSH_SECONDS)) return { ok: false as const, error: "Geçersiz mod." };
  const first = await pickPuzzle(clubId, START_RATING, []);
  if (!first) return { ok: false as const, error: "Bulmaca havuzu boş." };
  const now = Date.now();
  // Yarım kalmış eski koşuları kapat
  await dbForClub(clubId).puzzleRun.updateMany({ where: { userId, endedAt: null, mode: { not: PuzzleRunMode.DUEL } }, data: { endedAt: new Date(now) } });
  const run = await dbForClub(clubId).puzzleRun.create({
    data: { clubId, userId, mode, current: first.id, seen: first.id, endsAt: new Date(now + RUSH_SECONDS[mode] * 1000) },
  });
  return { ok: true as const, runId: run.id, puzzle: first, endsAt: run.endsAt.getTime(), serverNow: now };
}

export type RushAnswer =
  | { ok: false; error: string }
  | { ok: true; correct: boolean; score: number; mistakes: number; ended: false; next: PublicPuzzle; serverNow: number }
  | { ok: true; correct: boolean; score: number; mistakes: number; ended: true; best: number; isRecord: boolean; reason: string };

// timeUp: tarayıcının saati sıfırlandı. Sunucu kendi saatine göre süre (neredeyse) bittiyse hata saymadan kapatır.
export async function answerRush(clubId: string, userId: string, runId: string, puzzleId: string, played: string[], timeUp = false): Promise<RushAnswer> {
  const db = dbForClub(clubId);
  const run = await db.puzzleRun.findFirst({ where: { id: runId, userId } });
  if (!run || run.mode === PuzzleRunMode.DUEL) return { ok: false, error: "Yarış bulunamadı." };
  if (run.endedAt) return { ok: false, error: "Yarış bitti." };
  if (run.current !== puzzleId) return { ok: false, error: "Bu bulmaca şu an sorulmuyor." };
  const now = Date.now();

  const finish = async (score: number, mistakes: number, correct: boolean, reason: string): Promise<RushAnswer> => {
    const prevBest = await db.puzzleRun.aggregate({ where: { userId, mode: run.mode, endedAt: { not: null }, id: { not: run.id } }, _max: { score: true } });
    await db.puzzleRun.update({ where: { id: run.id }, data: { score, mistakes, current: null, endedAt: new Date(now) } });
    const best = Math.max(prevBest._max.score ?? 0, score);
    return { ok: true, correct, score, mistakes, ended: true, best, isRecord: score > (prevBest._max.score ?? 0) && score > 0, reason };
  };

  if (now > run.endsAt.getTime() + GRACE_MS) return finish(run.score, run.mistakes, false, "Süre doldu");
  if (timeUp) {
    if (now >= run.endsAt.getTime() - GRACE_MS) return finish(run.score, run.mistakes, false, "Süre doldu");
    return { ok: false, error: "Süre henüz dolmadı." }; // saat oynanmış olabilir: kabul etme
  }

  const puzzle = await prisma.puzzle.findFirst({ where: { AND: [{ id: puzzleId }, poolWhere(clubId)] } });
  const correct = !!puzzle && Array.isArray(played) && played.length <= 30 && verifySolution(puzzle, played.map(String));
  const score = run.score + (correct ? 1 : 0);
  const mistakes = run.mistakes + (correct ? 0 : 1);
  if (mistakes >= MAX_MISTAKES) return finish(score, mistakes, correct, "3 hata");

  const seen = seenOf(run.seen);
  const next = await pickPuzzle(clubId, START_RATING + score * STEP, seen);
  if (!next) return finish(score, mistakes, correct, "Bulmacalar bitti");
  await db.puzzleRun.update({
    where: { id: run.id },
    data: { score, mistakes, current: next.id, seen: [...seen.slice(-300), next.id].join(" ") },
  });
  return { ok: true, correct, score, mistakes, ended: false, next, serverNow: now };
}

// Kulüp sıralaması: her kişinin bu moddaki en iyi skoru
export async function rushLeaderboard(clubId: string, mode: string, since?: Date) {
  const rows = await dbForClub(clubId).puzzleRun.groupBy({
    by: ["userId"],
    where: { mode, endedAt: { not: null }, ...(since ? { startedAt: { gte: since } } : {}) },
    _max: { score: true },
    orderBy: { _max: { score: "desc" } },
    take: 20,
  });
  const names = new Map((await prisma.user.findMany({ where: { id: { in: rows.map((r) => r.userId) } }, select: { id: true, name: true } })).map((u) => [u.id, u.name]));
  return rows.map((r) => ({ userId: r.userId, name: names.get(r.userId) ?? "?", score: r._max.score ?? 0 }));
}

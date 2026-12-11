// lib/puzzles.ts
// Faz 7: bulmacalar.
// İSTİSNA (CLAUDE.md kural 1): Puzzle tablosu dbForClub'da değil; ortak havuz (clubId = null) +
// kulübün kendi bulmacaları için her sorguda poolWhere(clubId) kullanılır.

import { prisma, dbForClub } from "./tenant-db";
import { AssignmentType, Role } from "./constants";
import { parseMoves, validatePuzzle, verifySolution } from "./puzzle-logic";
import { findAssignment, canManageAssignment } from "./assignments";
import type { Viewer } from "./content";
import type { Result } from "./members";
import { examStarted } from "./exams";

const fail = (error: string): Result => ({ ok: false, error });

export const poolWhere = (clubId: string) => ({ OR: [{ clubId }, { clubId: null }] });

export const THEME_LABELS: Record<string, string> = {
  mate: "Mat", mateIn1: "1 hamlede mat", mateIn2: "2 hamlede mat", mateIn3: "3 hamlede mat",
  fork: "Çatal", pin: "Açmaz", skewer: "Şiş", hangingPiece: "Asılı taş", backRankMate: "Arka sıra matı",
  discoveredAttack: "Açarak saldırı", sacrifice: "Fedakârlık", deflection: "Saptırma", attraction: "Çekme",
  promotion: "Terfi", endgame: "Oyun sonu", middlegame: "Oyun ortası", opening: "Açılış",
  short: "Kısa", long: "Uzun", oneMove: "Tek hamle", crushing: "Ezici", advantage: "Üstünlük",
  defensiveMove: "Savunma", smotheredMate: "Boğmaca mat", doubleCheck: "Çifte şah", trappedPiece: "Kapana kısılmış taş",
};
export const themeLabel = (t: string) => THEME_LABELS[t] ?? t;

// ── 12.1 Günün bulmacası ────────────────────────
// Kulüp + tarihten üretilen sayı ile seçilir: o gün kulüpte herkese aynı bulmaca.
// Sadece günün başından önce eklenmiş bulmacalar arasından seçilir → gün içinde değişmez.
function hash(s: string) {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

export async function dailyPuzzle(clubId: string, dateKey: string, dayStart: Date) {
  const base = [poolWhere(clubId), { rating: { gte: 600, lte: 1800 } }];
  let where = { AND: [...base, { createdAt: { lt: dayStart } }] };
  let count = await prisma.puzzle.count({ where });
  if (count === 0) {
    // Havuz bugün ilk kez dolduysa (yeni kurulum) bugün eklenenlerden seç
    where = { AND: base };
    count = await prisma.puzzle.count({ where });
  }
  if (count === 0) return null;
  const p = await prisma.puzzle.findFirst({
    where,
    orderBy: { id: "asc" },
    skip: hash(`${clubId}:${dateKey}`) % count,
    include: { themes: { select: { theme: true } } },
  });
  return p;
}

// Bugün (kulüp saatine göre) günün bulmacasını çözen üyeler, ilk çözen önce
export async function dailySolvers(clubId: string, puzzleId: string, dayStart: Date) {
  const rows = await dbForClub(clubId).puzzleAttempt.findMany({
    where: { puzzleId, solved: true, createdAt: { gte: dayStart } },
    select: { userId: true, timeMs: true, createdAt: true, user: { select: { name: true } } },
    orderBy: { createdAt: "asc" },
  });
  const seen = new Set<string>();
  return rows.filter((r) => !seen.has(r.userId) && seen.add(r.userId));
}

export async function getPuzzle(clubId: string, id: string) {
  return prisma.puzzle.findFirst({
    where: { AND: [{ id }, poolWhere(clubId)] },
    include: { themes: { select: { theme: true } } },
  });
}

// En çok kullanılan temalar (filtre listesi için)
export async function popularThemes(clubId: string) {
  const rows = await prisma.puzzleTheme.groupBy({
    by: ["theme"],
    where: { puzzle: poolWhere(clubId) },
    _count: true,
    orderBy: { _count: { theme: "desc" } },
    take: 30,
  });
  return rows.map((r) => r.theme);
}

// Sıradaki bulmaca: filtreye uyan, bu kullanıcının henüz denemediği rastgele bir bulmaca
export async function nextPuzzleId(clubId: string, userId: string, f: { theme?: string; min?: number; max?: number }) {
  const where = {
    AND: [
      poolWhere(clubId),
      f.theme ? { themes: { some: { theme: f.theme } } } : {},
      { rating: { gte: f.min ?? 0, lte: f.max ?? 4000 } },
      { attempts: { none: { userId } } },
    ],
  };
  const count = await prisma.puzzle.count({ where });
  if (count === 0) return null;
  const p = await prisma.puzzle.findFirst({
    where,
    skip: Math.floor(Math.random() * count),
    orderBy: { id: "asc" },
    select: { id: true },
  });
  return p?.id ?? null;
}

// ── Deneme kaydı (sunucu çözümü yeniden doğrular) ──

export async function recordAttempt(
  v: Viewer,
  puzzleId: string,
  played: string[],
  timeMs: number,
  gaveUp: boolean,
): Promise<{ ok: true; solved: boolean } | { ok: false; error: string }> {
  const p = await getPuzzle(v.clubId, puzzleId);
  if (!p) return { ok: false, error: "Bulmaca bulunamadı." };
  const solved = !gaveUp && played.length > 0 && played.length <= 30 && verifySolution(p, played);
  await dbForClub(v.clubId).puzzleAttempt.create({
    data: {
      clubId: v.clubId, puzzleId, userId: v.userId, solved,
      timeMs: Number.isFinite(timeMs) ? Math.max(0, Math.min(Math.round(timeMs), 3_600_000)) : null,
    },
  });
  return { ok: true, solved };
}

// ── 7.4 Eğitmenin kendi bulmacası ──

export async function createClubPuzzle(
  v: Viewer,
  input: { fen: string; moves: string; rating: string; themes: string[] },
): Promise<Result & { id?: string }> {
  if (v.role !== Role.ADMIN && v.role !== Role.COACH) return fail("Bulmaca oluşturma yetkin yok.");
  const fen = input.fen.trim();
  const moves = parseMoves(input.moves).join(" ");
  const err = validatePuzzle(fen, moves, "club");
  if (err) return fail(err);
  const rating = Number(input.rating || 1500);
  if (!(Number.isInteger(rating) && rating >= 400 && rating <= 3000)) return fail("Zorluk puanı 400-3000 olmalı.");
  const themes = [...new Set(input.themes.map((t) => t.trim()).filter((t) => /^[a-zA-Z0-9]{2,50}$/.test(t)))].slice(0, 10);

  const p = await prisma.puzzle.create({
    data: {
      clubId: v.clubId, // kulübe özel (ortak havuza değil)
      fen, moves, rating, source: "club", createdById: v.userId,
      themes: { create: themes.map((theme) => ({ theme })) },
    },
  });
  return { ok: true, message: "Bulmaca kaydedildi.", id: p.id };
}

// ── 7.5 Bulmaca seti ödevi ──

async function managedPuzzleAssignment(v: Viewer, assignmentId: string) {
  const a = await findAssignment(v, assignmentId);
  if (!a || !canManageAssignment(v, a) || (a.type !== AssignmentType.PUZZLES && a.type !== AssignmentType.EXAM)) return null;
  return a;
}

export async function addPuzzleToAssignment(v: Viewer, assignmentId: string, puzzleId: string): Promise<Result> {
  const a = await managedPuzzleAssignment(v, assignmentId);
  if (!a) return fail("Bu ödeve bulmaca ekleyemezsin.");
  if (a.type === AssignmentType.EXAM && (await examStarted(v.clubId, a.id))) return fail("Sınava giren öğrenci var; sorular artık değiştirilemez.");
  if (!(await getPuzzle(v.clubId, puzzleId))) return fail("Bulmaca bulunamadı.");
  const count = await prisma.assignmentPuzzle.count({ where: { assignmentId } });
  if (count >= 50) return fail("Bir ödevde en fazla 50 bulmaca olabilir.");
  await prisma.assignmentPuzzle.upsert({
    where: { assignmentId_puzzleId: { assignmentId, puzzleId } },
    update: {},
    create: { assignmentId, puzzleId, order: count + 1 },
  });
  return { ok: true, message: "Bulmaca eklendi." };
}

export async function removePuzzleFromAssignment(v: Viewer, assignmentId: string, puzzleId: string): Promise<Result> {
  const a = await managedPuzzleAssignment(v, assignmentId);
  if (!a) return fail("Bu ödevi düzenleyemezsin.");
  if (a.type === AssignmentType.EXAM && (await examStarted(v.clubId, a.id))) return fail("Sınava giren öğrenci var; sorular artık değiştirilemez.");
  await prisma.assignmentPuzzle.deleteMany({ where: { assignmentId, puzzleId } });
  return { ok: true, message: "Bulmaca çıkarıldı." };
}

// Ödevdeki bulmacalar + verilen öğrencilerin (ödev verildikten sonra) çözdükleri
export async function puzzleAssignmentProgress(clubId: string, assignmentId: string, since: Date, userIds: string[]) {
  const items = await prisma.assignmentPuzzle.findMany({
    where: { assignmentId },
    orderBy: { order: "asc" },
    select: { puzzle: { select: { id: true, rating: true, themes: { select: { theme: true } } } } },
  });
  const solved = await dbForClub(clubId).puzzleAttempt.findMany({
    where: { solved: true, createdAt: { gte: since }, userId: { in: userIds }, puzzleId: { in: items.map((i) => i.puzzle.id) } },
    select: { userId: true, puzzleId: true },
  });
  const byUser = new Map<string, Set<string>>();
  for (const s of solved) byUser.set(s.userId, (byUser.get(s.userId) ?? new Set()).add(s.puzzleId));
  return { puzzles: items.map((i) => i.puzzle), solvedBy: byUser };
}

// ── 7.6 İstatistikler ──

export async function puzzleStats(clubId: string, userId: string) {
  const attempts = await dbForClub(clubId).puzzleAttempt.findMany({
    where: { userId },
    select: { solved: true, timeMs: true, createdAt: true, puzzle: { select: { id: true, rating: true, themes: { select: { theme: true } } } } },
    orderBy: { createdAt: "desc" },
    take: 2000,
  });
  const total = attempts.length;
  const solved = attempts.filter((a) => a.solved).length;
  const uniqueSolved = new Set(attempts.filter((a) => a.solved).map((a) => a.puzzle.id)).size;
  const byTheme = new Map<string, { total: number; solved: number }>();
  for (const a of attempts) {
    for (const { theme } of a.puzzle.themes) {
      const t = byTheme.get(theme) ?? { total: 0, solved: 0 };
      t.total++;
      if (a.solved) t.solved++;
      byTheme.set(theme, t);
    }
  }
  return {
    total,
    solved,
    uniqueSolved,
    rate: total ? Math.round((solved / total) * 100) : null,
    themes: [...byTheme.entries()]
      .map(([theme, t]) => ({ theme, ...t, rate: Math.round((t.solved / t.total) * 100) }))
      .sort((a, b) => b.total - a.total),
    recent: attempts.slice(0, 10),
  };
}

// ── 17.7 Hafıza oyunu: gerçek oyun pozisyonları (sadece taş dizilimi, çözüm yok) ──
// Havuzdan rastgele bir dilim alınır (SQL Server'da Prisma ile rastgele sıralama yok → rastgele skip)
export async function randomPlacements(clubId: string, take = 300) {
  const where = poolWhere(clubId);
  const total = await prisma.puzzle.count({ where });
  const skip = Math.floor(Math.random() * Math.max(0, total - take));
  const rows = await prisma.puzzle.findMany({ where, select: { fen: true }, orderBy: { id: "asc" }, skip, take });
  return [...new Set(rows.map((r) => r.fen.split(" ")[0]))];
}

// lib/learn/service.ts — Faz 13 öğrenme yolu (veritabanı)
// İSTİSNA (kural 1): LearnWorld/LearnLevel ortak içerik (clubId = null) + kulübün kendi dünyaları →
// worldWhere(clubId). LearnProgress kulübe bağlı (dbForClub).

import { prisma, dbForClub } from "../tenant-db";
import { AssignmentType, Role } from "../constants";
import type { Viewer } from "../content";
import type { Result } from "../members";
import { LevelType, reachPar, starsFor, validateLevel, type ReachTargetData } from "./types";

const fail = (error: string): Result => ({ ok: false, error });
export const worldWhere = (clubId: string) => ({ isPublished: true, OR: [{ clubId }, { clubId: null }] });

// Dünyalar + bu öğrencinin her dünyadaki yıldızı
export async function worldsWithProgress(clubId: string, userId: string) {
  const worlds = await prisma.learnWorld.findMany({
    where: worldWhere(clubId),
    select: { id: true, clubId: true, title: true, description: true, icon: true, order: true, _count: { select: { levels: true } } },
    orderBy: [{ clubId: "asc" }, { order: "asc" }],
  });
  const prog = await dbForClub(clubId).learnProgress.findMany({ where: { userId }, select: { stars: true, level: { select: { worldId: true } } } });
  const byWorld = new Map<string, { done: number; stars: number }>();
  for (const p of prog) {
    const w = byWorld.get(p.level.worldId) ?? { done: 0, stars: 0 };
    w.done++;
    w.stars += p.stars;
    byWorld.set(p.level.worldId, w);
  }
  return worlds.map((w) => ({ ...w, levels: w._count.levels, done: byWorld.get(w.id)?.done ?? 0, stars: byWorld.get(w.id)?.stars ?? 0 }));
}

export async function getWorld(clubId: string, worldId: string) {
  return prisma.learnWorld.findFirst({
    where: { AND: [{ id: worldId }, worldWhere(clubId)] },
    include: { levels: { orderBy: [{ stage: "asc" }, { order: "asc" }], select: { id: true, stage: true, order: true, type: true, title: true, timeLimitSec: true } } },
  });
}

export async function getLevel(clubId: string, levelId: string) {
  return prisma.learnLevel.findFirst({ where: { id: levelId, world: worldWhere(clubId) }, include: { world: { select: { id: true, title: true } } } });
}

// Seviye sonucu: yıldızı sunucu hesaplar (hata/hamle/süre), en iyisi saklanır.
// Not: çocuklar için alıştırma; sonuç tarayıcıdan gelir, makul sınırlar sunucuda kontrol edilir.
export async function submitLevel(
  v: Viewer, levelId: string,
  r: { mistakes: number; moves?: number; timeMs: number },
): Promise<{ ok: true; stars: number; best: number; nextLevelId: string | null } | { ok: false; error: string }> {
  const level = await getLevel(v.clubId, levelId);
  if (!level) return { ok: false, error: "Seviye bulunamadı." };
  const mistakes = Math.max(0, Math.min(99, Math.round(Number(r.mistakes) || 0)));
  const timeMs = Math.max(0, Math.round(Number(r.timeMs) || 0));
  if (level.timeLimitSec && timeMs > level.timeLimitSec * 1000 + 3000) return { ok: false, error: "Süre doldu." };
  const par = level.type === LevelType.REACH_TARGET ? (JSON.parse(level.data) as ReachTargetData).par ?? reachPar(JSON.parse(level.data)) : null;
  const stars = starsFor(level.type, { mistakes, moves: Number(r.moves) || 0, par });

  const db = dbForClub(v.clubId);
  const prev = await db.learnProgress.findFirst({ where: { userId: v.userId, levelId } });
  const best = Math.max(prev?.stars ?? 0, stars);
  if (prev) {
    await db.learnProgress.update({
      where: { id: prev.id },
      data: { stars: best, attempts: prev.attempts + 1, bestMs: prev.bestMs === null ? timeMs : Math.min(prev.bestMs, timeMs) },
    });
  } else {
    await db.learnProgress.create({ data: { clubId: v.clubId, userId: v.userId, levelId, stars, bestMs: timeMs } });
  }
  const next = await prisma.learnLevel.findFirst({
    where: {
      worldId: level.worldId,
      OR: [{ stage: level.stage, order: { gt: level.order } }, { stage: { gt: level.stage } }],
    },
    orderBy: [{ stage: "asc" }, { order: "asc" }],
    select: { id: true },
  });
  return { ok: true, stars, best, nextLevelId: next?.id ?? null };
}

export async function levelProgress(clubId: string, userId: string, worldId: string) {
  const rows = await dbForClub(clubId).learnProgress.findMany({ where: { userId, level: { worldId } }, select: { levelId: true, stars: true } });
  return new Map(rows.map((r) => [r.levelId, r.stars]));
}

// ── 13.3 Eğitmen: kulübe özel dünya / seviye ──

export async function createWorld(v: Viewer, input: { title: string; description: string; icon: string }): Promise<Result & { id?: string }> {
  if (v.role !== Role.ADMIN && v.role !== Role.COACH) return fail("Yetkin yok.");
  const title = input.title.trim();
  if (title.length < 2 || title.length > 200) return fail("Dünya adı 2-200 karakter olmalı.");
  const last = await prisma.learnWorld.aggregate({ where: { clubId: v.clubId }, _max: { order: true } });
  const w = await prisma.learnWorld.create({
    data: {
      clubId: v.clubId, slug: `kulup-${Date.now().toString(36)}`, order: (last._max.order ?? 0) + 1, title,
      description: input.description.trim().slice(0, 500) || null, icon: [...input.icon.trim()].slice(0, 2).join("") || "♟",
    },
  });
  return { ok: true, message: "Dünya oluşturuldu.", id: w.id };
}

export async function addLevel(
  v: Viewer, worldId: string,
  input: { title: string; stage: number; type: string; data: unknown; timeLimitSec: number | null },
): Promise<Result> {
  if (v.role !== Role.ADMIN && v.role !== Role.COACH) return fail("Yetkin yok.");
  const world = await prisma.learnWorld.findFirst({ where: { id: worldId, clubId: v.clubId } }); // sadece kulübün kendi dünyası
  if (!world) return fail("Bu dünyaya seviye ekleyemezsin (temel içerik değiştirilemez).");
  if (!(input.stage >= 1 && input.stage <= 4)) return fail("Bölüm seç.");
  if (input.timeLimitSec !== null && !(input.timeLimitSec >= 10 && input.timeLimitSec <= 600)) return fail("Süre 10-600 sn olmalı.");
  const err = validateLevel(input.type, input.data);
  if (err) return fail(err);
  const title = input.title.trim() || "Seviye";
  const last = await prisma.learnLevel.aggregate({ where: { worldId, stage: input.stage }, _max: { order: true } });
  await prisma.learnLevel.create({
    data: { worldId, stage: input.stage, order: (last._max.order ?? 0) + 1, type: input.type, title: title.slice(0, 200), data: JSON.stringify(input.data), timeLimitSec: input.timeLimitSec },
  });
  return { ok: true, message: "Seviye eklendi." };
}

// ── 13.4 Eğitmen paneli: öğrencilerin dünya ilerlemesi ──

export async function classProgress(clubId: string, userIds: string[]) {
  const [worlds, prog] = await Promise.all([
    prisma.learnWorld.findMany({ where: worldWhere(clubId), select: { id: true, title: true, icon: true, _count: { select: { levels: true } } }, orderBy: [{ clubId: "asc" }, { order: "asc" }] }),
    dbForClub(clubId).learnProgress.findMany({ where: { userId: { in: userIds } }, select: { userId: true, stars: true, level: { select: { worldId: true } } } }),
  ]);
  const cell = new Map<string, { done: number; stars: number }>();
  for (const p of prog) {
    const k = `${p.userId}:${p.level.worldId}`;
    const c = cell.get(k) ?? { done: 0, stars: 0 };
    c.done++;
    c.stars += p.stars;
    cell.set(k, c);
  }
  return { worlds, cell };
}

// Öğrenme ödevi: dünya seçilerek ödev oluşturulur (Assignment.type = LEARN)
export async function createLearnAssignment(v: Viewer, input: { worldId: string; groupId: string; dueAt: Date | null }): Promise<Result & { id?: string }> {
  if (v.role !== Role.ADMIN && v.role !== Role.COACH) return fail("Yetkin yok.");
  const world = await getWorld(v.clubId, input.worldId);
  if (!world) return fail("Dünya bulunamadı.");
  const g = await dbForClub(v.clubId).group.findFirst({ where: { id: input.groupId } });
  if (!g || (v.role === Role.COACH && g.coachId !== v.userId)) return fail("Bu sınıfa ödev veremezsin.");
  const a = await dbForClub(v.clubId).assignment.create({
    data: { clubId: v.clubId, title: `Öğrenme yolu: ${world.title}`, type: AssignmentType.LEARN, groupId: g.id, createdById: v.userId, learnWorldId: world.id, dueAt: input.dueAt },
  });
  return { ok: true, message: "Ödev verildi.", id: a.id };
}

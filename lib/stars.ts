// lib/stars.ts — 16.3 Motivasyon: yıldız verme, aylık sıralama, ayın öğrencisi
// Yıldız: her biri ayrı satır (StarAward). Aylık sıralama = o aydaki satır sayısı (ayrı sayaç tutulmaz).
// Ayın öğrencisi: yönetici seçer (MonthlyHonor, kulüpte ayda bir).

import { dbForClub } from "./tenant-db";
import { Role, StarReason } from "./constants";
import type { Result } from "./members";
import { isPeriod } from "./payments";
import { toDateKey, zonedToUtc } from "./time";

export type Actor = { clubId: string; userId: string; role: string; tz: string };
const fail = (error: string): Result => ({ ok: false, error });
const REASONS = Object.values(StarReason) as string[];

// ── Dönem (ay) yardımcıları: "YYYY-MM" ─────────────
export const currentPeriod = (tz: string) => toDateKey(new Date(), tz).slice(0, 7);

export function shiftPeriod(p: string, d: number) {
  const [y, m] = p.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1 + d, 1));
  return `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, "0")}`;
}

// Ayın başı ve sonraki ayın başı (kulübün saat diliminde) → createdAt filtresi
export function periodRange(period: string, tz: string) {
  return { gte: zonedToUtc(`${period}-01`, "00:00", tz), lt: zonedToUtc(`${shiftPeriod(period, 1)}-01`, "00:00", tz) };
}

export function periodLabel(period: string) {
  const [y, m] = period.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("tr-TR", { month: "long", year: "numeric", timeZone: "UTC" });
}

// ── Yetki ──────────────────────────────────────────
// Yönetici: kulüpteki her aktif öğrenciye · Eğitmen: sadece kendi sınıflarındaki öğrencilere
export async function canStar(a: Actor, studentId: string) {
  const db = dbForClub(a.clubId);
  const isStudent = await db.clubMember.count({ where: { userId: studentId, role: Role.STUDENT, isActive: true } });
  if (!isStudent) return false;
  if (a.role === Role.ADMIN) return true;
  if (a.role === Role.COACH) {
    // Kural 1: GroupMember'a bu kulübün sınıfı üzerinden eriş
    return (await db.group.count({ where: { coachId: a.userId, members: { some: { userId: studentId } } } })) > 0;
  }
  return false;
}

// ── Yıldız ─────────────────────────────────────────
export async function giveStar(a: Actor, studentId: string, reason: string, rawNote: string): Promise<Result> {
  if (!REASONS.includes(reason)) return fail("Bir sebep seç.");
  const note = rawNote.trim().slice(0, 200) || null;
  if (reason === StarReason.OTHER && !note) return fail("“Diğer” için kısa bir not yaz.");
  if (!(await canStar(a, studentId))) return fail("Bu öğrenciye yıldız veremezsin.");
  await dbForClub(a.clubId).starAward.create({
    data: { clubId: a.clubId, studentId, givenById: a.userId, reason, note },
  });
  return { ok: true, message: "⭐ Yıldız verildi." };
}

// Yanlış tıklama için: sadece veren kişi, sadece aynı gün geri alabilir
export async function undoStar(a: Actor, starId: string): Promise<Result> {
  const db = dbForClub(a.clubId);
  const star = await db.starAward.findFirst({ where: { id: starId, givenById: a.userId }, select: { createdAt: true } });
  if (!star) return fail("Kayıt bulunamadı.");
  if (toDateKey(star.createdAt, a.tz) !== toDateKey(new Date(), a.tz)) return fail("Sadece bugün verdiğin yıldızı geri alabilirsin.");
  await db.starAward.deleteMany({ where: { id: starId, givenById: a.userId } });
  return { ok: true, message: "Yıldız geri alındı." };
}

// Öğrenci başına bu ayki yıldız sayısı (studentIds verilirse sadece onlar)
export async function monthlyStarCounts(clubId: string, period: string, tz: string, studentIds?: string[]) {
  const rows = await dbForClub(clubId).starAward.groupBy({
    by: ["studentId"],
    where: { createdAt: periodRange(period, tz), ...(studentIds ? { studentId: { in: studentIds } } : {}) },
    _count: true,
  });
  return new Map(rows.map((r) => [r.studentId, r._count]));
}

// Sıralama: çok yıldızlı önce, eşitlikte isim sırası. Sıra numarası eşitlerde aynı kalır (1, 2, 2, 4).
export function rank<T extends { stars: number; name: string }>(rows: T[]) {
  const sorted = [...rows].sort((x, y) => y.stars - x.stars || x.name.localeCompare(y.name, "tr"));
  return sorted.map((r) => ({ ...r, rank: sorted.findIndex((s) => s.stars === r.stars) + 1 }));
}

// ── Ayın öğrencisi ─────────────────────────────────
export async function setHonor(a: Actor, period: string, studentId: string, rawNote: string): Promise<Result> {
  if (a.role !== Role.ADMIN) return fail("Bunu sadece yönetici yapabilir.");
  if (!isPeriod(period)) return fail("Dönem geçersiz.");
  const db = dbForClub(a.clubId);
  if (!(await db.clubMember.count({ where: { userId: studentId, role: Role.STUDENT, isActive: true } }))) return fail("Öğrenci seç.");
  const note = rawNote.trim().slice(0, 300) || null;
  await db.monthlyHonor.upsert({
    where: { clubId_period: { clubId: a.clubId, period } },
    create: { clubId: a.clubId, period, studentId, chosenById: a.userId, note },
    update: { studentId, chosenById: a.userId, note },
  });
  return { ok: true, message: "Ayın öğrencisi kaydedildi." };
}

export async function clearHonor(a: Actor, period: string): Promise<Result> {
  if (a.role !== Role.ADMIN) return fail("Bunu sadece yönetici yapabilir.");
  await dbForClub(a.clubId).monthlyHonor.deleteMany({ where: { period } });
  return { ok: true, message: "Seçim kaldırıldı." };
}

export function getHonor(clubId: string, period: string) {
  return dbForClub(clubId).monthlyHonor.findFirst({
    where: { period },
    select: { period: true, note: true, student: { select: { id: true, name: true } } },
  });
}

// Panelde gösterilecek en güncel seçim: bu ay ya da geçen ay (genelde ay sonunda seçilir)
export function latestHonor(clubId: string, tz: string) {
  const now = currentPeriod(tz);
  return dbForClub(clubId).monthlyHonor.findFirst({
    where: { period: { in: [now, shiftPeriod(now, -1)] } },
    select: { period: true, note: true, student: { select: { name: true } } },
    orderBy: { period: "desc" },
  });
}

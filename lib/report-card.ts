// lib/report-card.ts
// 21.1 Gelişim karnesi: bir öğrencinin bir okul dönemindeki özeti + eğitmen görüşü.
// Dönem anahtarı = öğretim yılının başladığı yıl + dönem:
//   "2026-1" → Eylül 2026 – Ocak 2027 · "2026-2" → Şubat – Haziran 2027 · "2026-Y" → Temmuz – Ağustos 2027 (yaz)
// Kural 1: clubId'si olan tablolar dbForClub ile; Attendance/TournamentPlayer üst kayıt (lesson/tournament) üzerinden.

import { prisma, dbForClub } from "./tenant-db";
import { AttendanceStatus, Role, StarReason, StarReasonLabel, type Role as RoleT } from "./constants";
import { assignmentTracking, isComplete } from "./assignment-tracking";
import { points } from "./tournament/pairing";
import { toDateKey, zonedToUtc } from "./time";
import type { Result } from "./members";

const TERM_RE = /^(\d{4})-(1|2|Y)$/;
export const MAX_NOTE = 2000;

export const isTermKey = (k: string) => TERM_RE.test(k);

// Bir günün (YYYY-MM-DD) hangi döneme düştüğü
export function termOf(dateKey: string) {
  const y = Number(dateKey.slice(0, 4));
  const m = Number(dateKey.slice(5, 7));
  if (m >= 9) return `${y}-1`;
  if (m === 1) return `${y - 1}-1`;
  if (m <= 6) return `${y - 1}-2`;
  return `${y - 1}-Y`;
}

export function termRange(key: string, tz: string) {
  const [, ys, part] = key.match(TERM_RE)!;
  const y = Number(ys);
  const [from, to] =
    part === "1" ? [`${y}-09-01`, `${y + 1}-02-01`] :
    part === "2" ? [`${y + 1}-02-01`, `${y + 1}-07-01`] :
                   [`${y + 1}-07-01`, `${y + 1}-09-01`];
  return { from: zonedToUtc(from, "00:00", tz), to: zonedToUtc(to, "00:00", tz) };
}

export function termLabel(key: string) {
  const [, ys, part] = key.match(TERM_RE)!;
  const y = Number(ys);
  if (part === "Y") return `${y + 1} yaz dönemi`;
  return `${y}–${y + 1} ${part}. dönem`;
}

// Seçici için: içinde bulunulan dönem ve öncekiler (en yeni önce)
export function recentTerms(todayKey: string, count = 6) {
  const order = ["1", "2", "Y"];
  const [, ys, part] = termOf(todayKey).match(TERM_RE)!;
  let y = Number(ys);
  let i = order.indexOf(part);
  const list: string[] = [];
  for (let n = 0; n < count; n++) {
    list.push(`${y}-${order[i]}`);
    i--;
    if (i < 0) { i = 2; y--; }
  }
  return list;
}

export const currentTerm = (tz: string) => termOf(toDateKey(new Date(), tz));

// Karnenin bütün verisi. Yetki (canViewStudent) çağıran tarafta kontrol edilir.
export async function reportCard(clubId: string, studentId: string, term: string, tz: string) {
  const db = dbForClub(clubId);
  const range = termRange(term, tz);
  const inRange = { gte: range.from, lt: range.to };

  const [member, groups, lessons, attempts, history, before, games, stars, levels, steps, entries, note] = await Promise.all([
    db.clubMember.findFirst({ where: { userId: studentId, role: Role.STUDENT }, select: { rating: true, user: { select: { name: true } } } }),
    db.group.findMany({ where: { members: { some: { userId: studentId } } }, select: { id: true, name: true, coach: { select: { name: true } } }, orderBy: { name: "asc" } }),
    db.lesson.findMany({ where: { startsAt: { ...inRange, lte: new Date() }, attendance: { some: { studentId } } }, select: { id: true } }),
    db.puzzleAttempt.findMany({ where: { userId: studentId, createdAt: inRange }, select: { solved: true, puzzleId: true } }),
    db.ratingHistory.findMany({ where: { userId: studentId, createdAt: inRange }, select: { rating: true, change: true, createdAt: true }, orderBy: { createdAt: "asc" }, take: 300 }),
    db.ratingHistory.findFirst({ where: { userId: studentId, createdAt: { lt: range.from } }, select: { rating: true }, orderBy: { createdAt: "desc" } }),
    db.game.findMany({ where: { status: "FINISHED", endedAt: inRange, OR: [{ whiteId: studentId }, { blackId: studentId }] }, select: { whiteId: true, result: true } }),
    db.starAward.findMany({ where: { studentId, createdAt: inRange }, select: { reason: true } }),
    db.learnProgress.count({ where: { userId: studentId, completedAt: inRange } }),
    db.courseStepDone.count({ where: { userId: studentId, createdAt: inRange } }),
    // TournamentPlayer'da clubId yok → turnuva bu kulübün olmalı
    prisma.tournamentPlayer.findMany({
      where: { userId: studentId, tournament: { clubId, OR: [{ startsAt: inRange }, { startsAt: null, createdAt: inRange }] } },
      select: { score: true, tournament: { select: { id: true, name: true, players: { select: { userId: true, score: true, tiebreak1: true, tiebreak2: true } } } } },
    }),
    db.reportNote.findFirst({ where: { studentId, term }, select: { text: true, updatedAt: true, author: { select: { name: true } } } }),
  ]);
  if (!member) return null;

  // Devam (Attendance'ta clubId yok: dersler yukarıda bu kulüpten geldi)
  const att = await prisma.attendance.findMany({ where: { studentId, lessonId: { in: lessons.map((l) => l.id) } }, select: { status: true } });
  const cnt = (s: string) => att.filter((a) => a.status === s).length;
  const counted = att.length - cnt(AttendanceStatus.EXCUSED);
  const attended = cnt(AttendanceStatus.PRESENT) + cnt(AttendanceStatus.LATE);

  // Ödevler: öğrencinin sınıflarında bu dönem verilenler (kulüp geneli ödevler her sınıfta tekrar gelir → id ile tekilleştir)
  const cells = new Map<string, ReturnType<typeof isComplete>>();
  const scores: number[] = [];
  for (const g of groups) {
    const { assignments, rows } = await assignmentTracking(clubId, g.id, range);
    const row = rows.find((r) => r.id === studentId);
    if (!row) continue;
    assignments.forEach((a, i) => {
      if (cells.has(a.id)) return;
      const c = row.cells[i];
      cells.set(a.id, isComplete(c));
      if (c.kind === "submit" && c.score !== null && a.maxScore) scores.push((c.score / a.maxScore) * 100);
    });
  }
  const assignTotal = cells.size;
  const assignDone = [...cells.values()].filter(Boolean).length;

  // Oyunlar
  let win = 0, draw = 0, loss = 0;
  for (const g of games) {
    const p = points(g.result);
    if (!p) continue;
    const mine = g.whiteId === studentId ? p[0] : p[1];
    if (mine === 1) win++; else if (mine === 0.5) draw++; else loss++;
  }

  // Puan: dönem başı = dönemden önceki son puan (yoksa ilk değişimden geri hesap), dönem sonu = son puan
  const startRating = before?.rating ?? (history.length ? history[0].rating - history[0].change : member.rating);
  const endRating = history.length ? history[history.length - 1].rating : startRating;

  const starCount = new Map<string, number>();
  for (const s of stars) starCount.set(s.reason, (starCount.get(s.reason) ?? 0) + 1);

  return {
    name: member.user.name,
    groups: groups.map((g) => ({ name: g.name, coach: g.coach?.name ?? null })),
    attendance: { total: att.length, attended, absent: cnt(AttendanceStatus.ABSENT), excused: cnt(AttendanceStatus.EXCUSED), rate: counted > 0 ? Math.round((attended / counted) * 100) : null },
    assignments: { total: assignTotal, done: assignDone, rate: assignTotal ? Math.round((assignDone / assignTotal) * 100) : null, avgScore: scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null },
    puzzles: { total: attempts.length, solved: new Set(attempts.filter((a) => a.solved).map((a) => a.puzzleId)).size, rate: attempts.length ? Math.round((attempts.filter((a) => a.solved).length / attempts.length) * 100) : null },
    rating: { start: startRating, end: endRating, history },
    games: { win, draw, loss, total: win + draw + loss },
    tournaments: entries.map((e) => {
      const sorted = [...e.tournament.players].sort((a, b) => b.score - a.score || b.tiebreak1 - a.tiebreak1 || b.tiebreak2 - a.tiebreak2);
      return { id: e.tournament.id, name: e.tournament.name, score: e.score, rank: sorted.findIndex((p) => p.userId === studentId) + 1, players: sorted.length };
    }),
    stars: {
      total: stars.length,
      byReason: Object.values(StarReason).map((r) => ({ label: StarReasonLabel[r], count: starCount.get(r) ?? 0 })).filter((r) => r.count > 0),
    },
    learning: { levels, steps },
    note,
  };
}

export type ReportCardData = NonNullable<Awaited<ReturnType<typeof reportCard>>>;

// Eğitmen görüşü: boş metin → görüş silinir. Yetki (rol + canViewStudent) çağıran tarafta.
export async function saveReportNote(v: { clubId: string; userId: string; role: RoleT | string }, studentId: string, term: string, text: string): Promise<Result> {
  if (v.role !== Role.ADMIN && v.role !== Role.COACH) return { ok: false, error: "Yetkin yok." };
  if (!isTermKey(term)) return { ok: false, error: "Geçersiz dönem." };
  const t = text.trim();
  if (t.length > MAX_NOTE) return { ok: false, error: `Görüş en fazla ${MAX_NOTE} karakter olabilir.` };
  const db = dbForClub(v.clubId);
  const existing = await db.reportNote.findFirst({ where: { studentId, term }, select: { id: true } });
  if (!t) {
    if (existing) await db.reportNote.delete({ where: { id: existing.id } });
    return { ok: true, message: "Görüş silindi." };
  }
  if (existing) await db.reportNote.update({ where: { id: existing.id }, data: { text: t, authorId: v.userId } });
  else await db.reportNote.create({ data: { clubId: v.clubId, studentId, term, text: t, authorId: v.userId } });
  return { ok: true, message: "Görüş kaydedildi." };
}

// lib/exams.ts
// 21.3 Sınav: süreli bulmaca testi (Assignment.type = EXAM, sorular AssignmentPuzzle).
// Sunucu otoritedir (Bulmaca Yarışı gibi): süreyi sunucu tutar, sadece sıradaki sorunun cevabı kabul edilir,
// cevap chess.js ile yeniden oynatılarak doğrulanır. Her öğrencinin tek hakkı var, her soruya tek cevap.
// Kural 1: ExamAttempt'te clubId var (dbForClub); AssignmentPuzzle'da yok → ödev önce bu kulüpte bulunur.

import { prisma, dbForClub } from "./tenant-db";
import { AssignmentType, Role } from "./constants";
import { findAssignment } from "./assignments";
import { verifySolution } from "./puzzle-logic";
import type { Viewer } from "./content";
import type { PublicPuzzle } from "./rush";

const GRACE_MS = 3000; // ağ gecikmesi payı

type ExamRow = { id: string; type: string; dueAt: Date | null; timeLimitMin: number | null };
type Attempt = { id: string; current: number; results: string; score: number; startedAt: Date; endsAt: Date; finishedAt: Date | null };

async function questions(assignmentId: string): Promise<PublicPuzzle[]> {
  const rows = await prisma.assignmentPuzzle.findMany({
    where: { assignmentId },
    select: { puzzle: { select: { id: true, fen: true, moves: true, source: true, rating: true } } },
    orderBy: { order: "asc" },
  });
  return rows.map((r) => r.puzzle);
}

export const examQuestionCount = (assignmentId: string) => prisma.assignmentPuzzle.count({ where: { assignmentId } });

// Süresi geçmiş ama kapanmamış girişi kapat (tarayıcı kapandıysa sınav yine biter)
async function closeIfExpired(clubId: string, at: Attempt): Promise<Attempt> {
  if (at.finishedAt || Date.now() <= at.endsAt.getTime() + GRACE_MS) return at;
  const finishedAt = at.endsAt;
  await dbForClub(clubId).examAttempt.update({ where: { id: at.id }, data: { finishedAt } });
  return { ...at, finishedAt };
}

export type ExamState =
  | { status: "closed"; reason: string; total: number }
  | { status: "ready"; total: number; minutes: number }
  | { status: "running"; total: number; index: number; puzzle: PublicPuzzle; endsAt: number; serverNow: number; results: string }
  | { status: "finished"; total: number; score: number; results: string; usedSec: number };

async function examFor(v: Viewer, assignmentId: string): Promise<ExamRow | null> {
  const a = await findAssignment(v, assignmentId); // görünürlük (sınıf) kontrolü dahil
  return a && a.type === AssignmentType.EXAM ? a : null;
}

async function stateOf(v: Viewer, a: ExamRow, at: Attempt | null, qs?: PublicPuzzle[]): Promise<ExamState> {
  const list = qs ?? (await questions(a.id));
  const total = list.length;
  if (at) {
    at = await closeIfExpired(v.clubId, at);
    if (at.finishedAt || at.current >= total) {
      return { status: "finished", total, score: at.score, results: at.results, usedSec: Math.max(0, Math.round(((at.finishedAt ?? new Date()).getTime() - at.startedAt.getTime()) / 1000)) };
    }
    return { status: "running", total, index: at.current, puzzle: list[at.current], endsAt: at.endsAt.getTime(), serverNow: Date.now(), results: at.results };
  }
  if (total === 0) return { status: "closed", reason: "Sınavda henüz soru yok.", total };
  if (a.dueAt && a.dueAt.getTime() < Date.now()) return { status: "closed", reason: "Sınavın süresi geçti.", total };
  return { status: "ready", total, minutes: a.timeLimitMin ?? 10 };
}

const attemptSelect = { id: true, current: true, results: true, score: true, startedAt: true, endsAt: true, finishedAt: true } as const;

// Öğrencinin sınav ekranı için durum
export async function examState(v: Viewer, assignmentId: string): Promise<ExamState | null> {
  if (v.role !== Role.STUDENT) return null;
  const a = await examFor(v, assignmentId);
  if (!a) return null;
  const at = await dbForClub(v.clubId).examAttempt.findFirst({ where: { assignmentId, userId: v.userId }, select: attemptSelect });
  return stateOf(v, a, at);
}

export async function startExam(v: Viewer, assignmentId: string): Promise<{ ok: true; state: ExamState } | { ok: false; error: string }> {
  if (v.role !== Role.STUDENT) return { ok: false, error: "Sınava sadece öğrenciler girer." };
  const a = await examFor(v, assignmentId);
  if (!a) return { ok: false, error: "Sınav bulunamadı." };
  const db = dbForClub(v.clubId);
  const existing = await db.examAttempt.findFirst({ where: { assignmentId, userId: v.userId }, select: attemptSelect });
  if (existing) return { ok: true, state: await stateOf(v, a, existing) }; // ikinci hak yok: kaldığı yerden
  const qs = await questions(a.id);
  const ready = await stateOf(v, a, null, qs);
  if (ready.status !== "ready") return { ok: false, error: ready.status === "closed" ? ready.reason : "Sınav başlatılamadı." };
  const now = Date.now();
  let endsAt = now + ready.minutes * 60_000;
  if (a.dueAt) endsAt = Math.min(endsAt, a.dueAt.getTime()); // son tarihi geçemez
  try {
    const at = await db.examAttempt.create({
      data: { clubId: v.clubId, assignmentId, userId: v.userId, endsAt: new Date(endsAt) },
      select: attemptSelect,
    });
    return { ok: true, state: await stateOf(v, a, at, qs) };
  } catch {
    // Aynı anda iki sekmeden başlatıldıysa (@@unique) var olanı kullan
    const at = await db.examAttempt.findFirst({ where: { assignmentId, userId: v.userId }, select: attemptSelect });
    return at ? { ok: true, state: await stateOf(v, a, at, qs) } : { ok: false, error: "Sınav başlatılamadı." };
  }
}

// index: tarayıcının cevapladığı soru sırası (sunucudaki "current" ile aynı olmalı). timeUp: tarayıcının saati bitti.
export async function answerExam(
  v: Viewer, assignmentId: string, index: number, played: string[], timeUp = false,
): Promise<{ ok: true; correct: boolean | null; state: ExamState } | { ok: false; error: string }> {
  if (v.role !== Role.STUDENT) return { ok: false, error: "Sınava sadece öğrenciler girer." };
  const a = await examFor(v, assignmentId);
  if (!a) return { ok: false, error: "Sınav bulunamadı." };
  const db = dbForClub(v.clubId);
  const found = await db.examAttempt.findFirst({ where: { assignmentId, userId: v.userId }, select: attemptSelect });
  if (!found) return { ok: false, error: "Sınava başlamadın." };
  const qs = await questions(a.id);
  const at = await closeIfExpired(v.clubId, found);
  if (at.finishedAt || at.current >= qs.length) return { ok: true, correct: null, state: await stateOf(v, a, at, qs) };
  const now = Date.now();

  if (timeUp) {
    if (now < at.endsAt.getTime() - GRACE_MS) return { ok: false, error: "Süre henüz dolmadı." }; // saat oynanmış olabilir
    const done = await db.examAttempt.update({ where: { id: at.id }, data: { finishedAt: new Date(Math.min(now, at.endsAt.getTime())) }, select: attemptSelect });
    return { ok: true, correct: null, state: await stateOf(v, a, done, qs) };
  }
  if (index !== at.current) return { ok: false, error: "Bu soru şu an sorulmuyor." };

  const q = qs[at.current];
  const correct = Array.isArray(played) && played.length <= 30 && verifySolution(q, played.map(String));
  const current = at.current + 1;
  const done = await db.examAttempt.update({
    where: { id: at.id },
    data: {
      current,
      results: at.results + (correct ? "1" : "0"),
      score: at.score + (correct ? 1 : 0),
      ...(current >= qs.length ? { finishedAt: new Date(now) } : {}),
    },
    select: attemptSelect,
  });
  return { ok: true, correct, state: await stateOf(v, a, done, qs) };
}

// Eğitmen: sınıfın sonuç tablosu (öğrenci listesi çağıran taraftan)
export async function examResults(clubId: string, assignmentId: string) {
  const rows = await dbForClub(clubId).examAttempt.findMany({ where: { assignmentId }, select: { userId: true, ...attemptSelect } });
  const now = Date.now();
  return new Map(
    rows.map((r) => {
      const finished = !!r.finishedAt || now > r.endsAt.getTime() + GRACE_MS;
      const end = r.finishedAt ?? (finished ? r.endsAt : null);
      return [r.userId, { score: r.score, results: r.results, finished, usedSec: end ? Math.max(0, Math.round((end.getTime() - r.startedAt.getTime()) / 1000)) : null }];
    }),
  );
}

// Bir öğrenci başladıysa sorular değişmez (cevaplar soru sırasına göre tutuluyor)
export async function examStarted(clubId: string, assignmentId: string) {
  return (await dbForClub(clubId).examAttempt.count({ where: { assignmentId } })) > 0;
}

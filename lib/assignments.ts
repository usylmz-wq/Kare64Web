// lib/assignments.ts
// Faz 6: ödevler, teslimler, puanlama.
// - Ödev bir sınıfa (veya yönetici için tüm kulübe) verilir.
// - Yönetebilen: yönetici, ödevi oluşturan eğitmen, sınıfın eğitmeni.
// - Öğrenci: kendi sınıflarının + kulüp geneli ödevlerini görür, sadece kendi teslimini yapar/görür.

import { dbForClub } from "./tenant-db";
import { AssignmentType, EXAM_MAX_MINUTES, EXAM_MIN_MINUTES, Role } from "./constants";
import { isDateKey, isTime, zonedToUtc } from "./time";
import { visibleGroupIds } from "./visibility";
import { deleteStoredFile, saveFile, validateUpload } from "./storage";
import type { Result } from "./members";
import type { Viewer } from "./content";

const fail = (error: string): Result => ({ ok: false, error });

export async function assignmentWhere(v: Viewer) {
  if (v.role === Role.ADMIN) return {};
  const groupIds = await visibleGroupIds(v.clubId, v.userId, v.role);
  if (v.role === Role.COACH) return { OR: [{ createdById: v.userId }, { groupId: { in: groupIds } }] };
  return { OR: [{ groupId: null }, { groupId: { in: groupIds } }] };
}

export async function findAssignment(v: Viewer, id: string) {
  return dbForClub(v.clubId).assignment.findFirst({
    where: { AND: [{ id }, await assignmentWhere(v)] },
    include: { group: { select: { id: true, name: true, coachId: true } }, createdBy: { select: { name: true } } },
  });
}

export function canManageAssignment(v: Viewer, a: { createdById: string; group: { coachId: string | null } | null }) {
  return v.role === Role.ADMIN || (v.role === Role.COACH && (a.createdById === v.userId || a.group?.coachId === v.userId));
}

// ── 6.1 Ödev oluşturma ──────────────────────────

export type AssignmentInput = {
  title: string; description: string; groupId: string; type: string;
  dueDate: string; dueTime: string; maxScore: string; file: File | null;
  timeLimit?: string; // 21.3 sınav süresi (dakika)
};

export async function createAssignment(v: Viewer, tz: string, input: AssignmentInput): Promise<Result & { id?: string }> {
  const title = input.title.trim();
  if (title.length < 2 || title.length > 300) return fail("Başlık 2-300 karakter olmalı.");
  const type = input.type || AssignmentType.HOMEWORK;
  // LEARN türü sadece öğrenme yolu sayfasından (dünya seçilerek) verilir
  if (!([AssignmentType.HOMEWORK, AssignmentType.TASK, AssignmentType.PUZZLES, AssignmentType.EXAM] as string[]).includes(type)) return fail("Geçersiz ödev türü.");
  const isExam = type === AssignmentType.EXAM;
  let timeLimitMin: number | null = null;
  if (isExam) {
    timeLimitMin = Number(input.timeLimit);
    if (!(Number.isInteger(timeLimitMin) && timeLimitMin >= EXAM_MIN_MINUTES && timeLimitMin <= EXAM_MAX_MINUTES)) return fail(`Sınav süresi ${EXAM_MIN_MINUTES}-${EXAM_MAX_MINUTES} dakika olmalı.`);
  }

  const groupId = input.groupId || null;
  if (v.role !== Role.ADMIN && !groupId) return fail("Sınıf seç.");
  if (groupId) {
    const g = await dbForClub(v.clubId).group.findFirst({ where: { id: groupId } });
    if (!g || (v.role === Role.COACH && g.coachId !== v.userId)) return fail("Bu sınıfa ödev veremezsin.");
  }

  let dueAt: Date | null = null;
  if (input.dueDate) {
    if (!isDateKey(input.dueDate) || (input.dueTime && !isTime(input.dueTime))) return fail("Son tarih geçersiz.");
    dueAt = zonedToUtc(input.dueDate, input.dueTime || "23:59", tz);
  }
  let maxScore: number | null = null;
  if (input.maxScore && !isExam) { // sınavın puanı = doğru soru sayısı
    maxScore = Number(input.maxScore);
    if (!(Number.isInteger(maxScore) && maxScore >= 1 && maxScore <= 1000)) return fail("En yüksek puan 1-1000 arası olmalı.");
  }
  if (input.file) {
    const err = validateUpload(input.file);
    if (err) return fail(err);
  }

  const db = dbForClub(v.clubId);
  const a = await db.assignment.create({
    data: {
      clubId: v.clubId, title, description: input.description.trim() || null, type, dueAt, maxScore, groupId, timeLimitMin,
      createdById: v.userId,
    },
  });
  if (input.file) {
    await saveFile("assignments", v.clubId, a.id, input.file);
    await db.assignment.update({ where: { id: a.id }, data: { fileUrl: `/dosya/odev/${a.id}` } });
  }
  return { ok: true, message: "Ödev oluşturuldu.", id: a.id };
}

export async function deleteAssignment(v: Viewer, id: string): Promise<Result> {
  const a = await findAssignment(v, id);
  if (!a || !canManageAssignment(v, a)) return fail("Bu ödevi silemezsin.");
  const subs = await dbForClub(v.clubId).submission.findMany({ where: { assignmentId: id }, select: { id: true } });
  await dbForClub(v.clubId).assignment.delete({ where: { id } }); // teslimler cascade ile silinir
  await deleteStoredFile("assignments", v.clubId, id);
  await Promise.all(subs.map((s) => deleteStoredFile("submissions", v.clubId, s.id)));
  return { ok: true, message: "Ödev silindi." };
}

// Ödevin hedef öğrencileri: sınıfın öğrencileri (sınıf yoksa kulübün tüm aktif öğrencileri)
export async function assignmentStudents(clubId: string, groupId: string | null) {
  return dbForClub(clubId).clubMember.findMany({
    where: { role: Role.STUDENT, isActive: true, ...(groupId ? { user: { memberships: { some: { groupId } } } } : {}) },
    select: { user: { select: { id: true, name: true } } },
    orderBy: { user: { name: "asc" } },
  });
}

// ── 6.2 Öğrenci teslimi ─────────────────────────

export async function submitAssignment(
  v: Viewer,
  assignmentId: string,
  input: { content: string; pgn: string; file: File | null },
): Promise<Result> {
  if (v.role !== Role.STUDENT) return fail("Sadece öğrenciler teslim yapabilir.");
  const a = await findAssignment(v, assignmentId); // görünürlük = bu öğrenciye verilmiş mi
  if (!a) return fail("Ödev bulunamadı.");
  if (a.type === AssignmentType.PUZZLES) return fail("Bulmaca ödevleri bulmaca ekranından çözülür.");
  if (a.type === AssignmentType.LEARN) return fail("Öğrenme yolu ödevi seviyeler oynanarak tamamlanır.");
  if (a.type === AssignmentType.COURSE) return fail("Müfredat ödevi bölümler bitirilerek tamamlanır.");
  if (a.type === AssignmentType.EXAM) return fail("Sınav, sınav ekranından çözülür.");
  const db = dbForClub(v.clubId);
  const existing = await db.submission.findFirst({ where: { assignmentId, studentId: v.userId } });
  if (existing?.gradedAt) return fail("Ödev puanlandı; artık değiştirilemez.");

  const content = input.content.trim();
  const pgn = input.pgn.trim();
  if (!content && !pgn && !input.file) return fail("Metin, PGN veya dosyadan en az birini gönder.");
  if (content.length > 20_000 || pgn.length > 200_000) return fail("Teslim çok uzun.");
  if (input.file) {
    const err = validateUpload(input.file);
    if (err) return fail(err);
  }

  const data = { content: content || null, pgn: pgn || null, submittedAt: new Date() };
  const sub = existing
    ? await db.submission.update({ where: { id: existing.id }, data })
    : await db.submission.create({ data: { ...data, clubId: v.clubId, assignmentId, studentId: v.userId } });
  if (input.file) {
    await deleteStoredFile("submissions", v.clubId, sub.id);
    await saveFile("submissions", v.clubId, sub.id, input.file);
    await db.submission.update({ where: { id: sub.id }, data: { fileUrl: `/dosya/teslim/${sub.id}` } });
  }
  const late = a.dueAt && data.submittedAt > a.dueAt;
  return { ok: true, message: late ? "Teslim edildi (son tarihten sonra)." : "Teslim edildi." };
}

// ── 6.3 Puanlama ────────────────────────────────

export async function gradeSubmission(
  v: Viewer,
  submissionId: string,
  input: { score: string; feedback: string },
): Promise<Result> {
  const db = dbForClub(v.clubId);
  const sub = await db.submission.findFirst({ where: { id: submissionId }, select: { assignmentId: true } });
  if (!sub) return fail("Teslim bulunamadı.");
  const a = await findAssignment(v, sub.assignmentId);
  if (!a || !canManageAssignment(v, a)) return fail("Bu teslimi puanlayamazsın.");

  let score: number | null = null;
  if (a.maxScore !== null) {
    score = Number(input.score);
    if (input.score === "" || !(Number.isInteger(score) && score >= 0 && score <= a.maxScore)) {
      return fail(`Puan 0-${a.maxScore} arası tam sayı olmalı.`);
    }
  }
  await db.submission.update({
    where: { id: submissionId },
    data: { score, feedback: input.feedback.trim() || null, gradedAt: new Date() },
  });
  return { ok: true, message: "Değerlendirme kaydedildi." };
}

// Dosya indirme yetkisi: öğrencinin kendisi veya ödevi yönetebilen
export async function canReadSubmission(v: Viewer, submissionId: string) {
  const sub = await dbForClub(v.clubId).submission.findFirst({ where: { id: submissionId } });
  if (!sub) return false;
  if (sub.studentId === v.userId) return true;
  const a = await findAssignment(v, sub.assignmentId);
  return !!a && canManageAssignment(v, a);
}

// lib/course-assignments.ts
// 18.1 Müfredat dersi ödevi: eğitmen müfredattaki bir dersi sınıfa ödev olarak verir,
// öğrenci dersin bölümlerini (CourseStep) sırayla bitirir.
// - İlerleme öğrenciye bağlı (CourseStepDone): aynı ders tekrar verilirse kaldığı yerden devam eder.
// - Soru bölümü (QUIZ) sunucuda doğrulanır: öğrencinin hamleleri verifySolution ile baştan oynatılır (kural 6/7 gibi).
// - CourseLesson / CourseStep'te clubId yok → her zaman course.clubId üzerinden kontrol edilir (kural 1).

import { dbForClub, prisma } from "./tenant-db";
import { AssignmentType, Role, StepType, isGameStep } from "./constants";
import { verifyGame } from "./learn/types";
import { findAssignment } from "./assignments";
import { audioFor } from "./audio";
import { findCourseLesson } from "./courses";
import { isDateKey, isTime, zonedToUtc } from "./time";
import { verifySolution } from "./puzzle-logic";
import type { Viewer } from "./content";
import type { Result } from "./members";

const fail = (error: string): Result => ({ ok: false, error });

export async function createCourseAssignment(
  v: Viewer,
  tz: string,
  input: { courseLessonId: string; groupId: string; dueDate: string; dueTime: string },
): Promise<Result & { id?: string }> {
  if (v.role !== Role.ADMIN && v.role !== Role.COACH) return fail("Yetkin yok.");
  const lesson = await findCourseLesson(v.clubId, input.courseLessonId);
  if (!lesson) return fail("Ders bulunamadı.");
  const steps = await prisma.courseStep.count({ where: { courseLessonId: lesson.id } });
  if (steps === 0) return fail("Bu derste henüz bölüm yok. Önce bölüm ekle.");

  const db = dbForClub(v.clubId);
  const g = await db.group.findFirst({ where: { id: input.groupId } });
  if (!g || (v.role === Role.COACH && g.coachId !== v.userId)) return fail("Bu sınıfa ödev veremezsin.");

  let dueAt: Date | null = null;
  if (input.dueDate) {
    if (!isDateKey(input.dueDate) || (input.dueTime && !isTime(input.dueTime))) return fail("Son tarih geçersiz.");
    dueAt = zonedToUtc(input.dueDate, input.dueTime || "23:59", tz);
  }
  const a = await db.assignment.create({
    data: {
      clubId: v.clubId, title: lesson.title.slice(0, 300), description: lesson.description,
      type: AssignmentType.COURSE, groupId: g.id, createdById: v.userId, courseLessonId: lesson.id, dueAt,
    },
  });
  return { ok: true, message: "Ödev verildi.", id: a.id };
}

// Dersin bölümleri + öğrencilerin bitirdikleri (userIds boşsa sadece bölümler)
export async function courseProgress(clubId: string, courseLessonId: string, userIds: string[]) {
  const lesson = await findCourseLesson(clubId, courseLessonId);
  if (!lesson) return null;
  const rows = await prisma.courseStep.findMany({
    where: { courseLessonId },
    select: { id: true, type: true, title: true, text: true, fen: true, moves: true, data: true, audioName: true, audioMarks: true },
    orderBy: { order: "asc" },
  });
  // 20.2 Ses kaydı varsa oynatıcıya adres + zamanlar (dosya adı istemciye gitmez)
  const steps = rows.map(({ audioName, audioMarks, ...s }) => ({ ...s, audio: audioFor("ders-ses", s.id, audioName, audioMarks) }));
  const done = userIds.length
    ? await dbForClub(clubId).courseStepDone.findMany({ where: { userId: { in: userIds }, stepId: { in: steps.map((s) => s.id) } }, select: { userId: true, stepId: true } })
    : [];
  const doneBy = new Map<string, Set<string>>();
  for (const d of done) doneBy.set(d.userId, (doneBy.get(d.userId) ?? new Set()).add(d.stepId));
  return { lesson, steps, doneBy };
}

// Öğrenci bir bölümü bitirdi. Anlatım: okuması yeter. Soru: hamleleri doğru olmalı. Oyun: proof (moves) doğru olmalı.
export async function completeStep(v: Viewer, assignmentId: string, stepId: string, moves: string[]): Promise<Result> {
  if (v.role !== Role.STUDENT) return fail("İlerleme sadece öğrenciler için kaydedilir.");
  const a = await findAssignment(v, assignmentId); // görünürlük: öğrencinin sınıfının ödevi mi?
  if (!a || a.type !== AssignmentType.COURSE || !a.courseLessonId) return fail("Ödev bulunamadı.");
  const step = await prisma.courseStep.findFirst({ where: { id: stepId, courseLessonId: a.courseLessonId, courseLesson: { course: { clubId: v.clubId } } } });
  if (!step) return fail("Bölüm bulunamadı.");
  if (step.type === StepType.QUIZ) {
    const clean = moves.filter((m) => /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(m)).slice(0, 60);
    if (!verifySolution({ fen: step.fen, moves: step.moves, source: null }, clean)) return fail("Çözüm doğru değil.");
  } else if (isGameStep(step.type)) {
    // 18.2 Oyun bölümü: taşın yolu / işaretlenen kareler sunucuda yeniden kontrol edilir
    let data;
    try {
      data = JSON.parse(step.data ?? "");
    } catch {
      return fail("Bölüm ayarları bozuk.");
    }
    if (!verifyGame(step.type, data, moves.map(String).slice(0, 200))) return fail("Oyun tamamlanmadı.");
  }
  const db = dbForClub(v.clubId);
  const exists = await db.courseStepDone.findFirst({ where: { userId: v.userId, stepId } });
  if (!exists) {
    try {
      await db.courseStepDone.create({ data: { clubId: v.clubId, userId: v.userId, stepId } });
    } catch {
      // aynı anda iki istek → benzersizlik kuralı; zaten kaydedilmiş demektir
    }
  }
  return { ok: true, message: "Bölüm tamamlandı." };
}

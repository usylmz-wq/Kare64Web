// lib/lesson-session.ts — 23.3 Ders oturumu: yoklama + öğrenci değerlendirmesi + konu + "Dersi tamamla".
// Kural 1: Attendance'ta clubId yok → ders (Lesson) önce bu kulüpte bulunur, öğrenciler o dersin sınıfından gelir.

import { AttendanceStatus, Role } from "./constants";
import { dbForClub, prisma } from "./tenant-db";
import { findLesson } from "./groups";
import { groupLessonStatus } from "./group-courses";
import type { Result } from "./members";

const fail = (error: string): Result => ({ ok: false, error });
export const MAX_EVAL_NOTE = 500;
const STATUSES = Object.values(AttendanceStatus) as string[];
// Derste olan (değerlendirilmesi gereken) durumlar
export const ATTENDED: string[] = [AttendanceStatus.PRESENT, AttendanceStatus.LATE];

export type SessionRow = { studentId: string; status: string | null; note: string };
export type SessionInput = { courseLessonId: string | null; notes: string; rows: SessionRow[] };

// Oturum ekranının verisi
export async function loadLessonSession(clubId: string, lessonId: string) {
  const lesson = await findLesson(clubId, lessonId);
  if (!lesson) return null;
  const db = dbForClub(clubId);
  const [students, records, status, allCourses, given] = await Promise.all([
    db.clubMember.findMany({
      where: { role: Role.STUDENT, user: { memberships: { some: { groupId: lesson.groupId } } } },
      select: { user: { select: { id: true, name: true } } },
      orderBy: { user: { name: "asc" } },
    }),
    prisma.attendance.findMany({ where: { lessonId }, select: { studentId: true, status: true, note: true, student: { select: { name: true } } } }),
    groupLessonStatus(clubId, lesson.groupId),
    db.course.findMany({
      select: { id: true, title: true, lessons: { select: { id: true, title: true, _count: { select: { steps: true } } }, orderBy: { order: "asc" } } },
      orderBy: [{ order: "asc" }, { createdAt: "asc" }],
    }),
    // Bu sınıfa ödev olarak verilmiş müfredat dersleri (en yenisi önce)
    db.assignment.findMany({
      where: { groupId: lesson.groupId, courseLessonId: { not: null } },
      select: { courseLessonId: true, createdAt: true },
      orderBy: { createdAt: "desc" },
    }),
  ]);
  const byId = new Map(records.map((r) => [r.studentId, r]));
  const rows = [
    ...students.map((s) => ({ id: s.user.id, name: s.user.name })),
    // sınıftan sonradan çıkmış ama yoklaması olan
    ...records.filter((r) => !students.some((s) => s.user.id === r.studentId)).map((r) => ({ id: r.studentId, name: r.student.name })),
  ].map((s) => ({ ...s, status: byId.get(s.id)?.status ?? null, note: byId.get(s.id)?.note ?? "" }));

  // Konu işaretleri: sınıfın müfredatları önce, sonra kulübün diğer müfredatları
  const markOf = new Map(status.statuses.flatMap((c) => c.topics.map((t) => [t.id, t.mark] as const)));
  const assignedIds = new Set(status.statuses.map((c) => c.courseId));
  const homework = new Map<string, Date>();
  for (const a of given) if (!homework.has(a.courseLessonId!)) homework.set(a.courseLessonId!, a.createdAt);
  const courses = [...allCourses].sort((a, b) => Number(assignedIds.has(b.id)) - Number(assignedIds.has(a.id))).map((c) => ({
    id: c.id,
    title: c.title,
    isPrimary: status.primary?.courseId === c.id,
    isAssigned: assignedIds.has(c.id),
    topics: c.lessons.map((t) => ({ id: t.id, title: t.title, steps: t._count.steps, mark: markOf.get(t.id) ?? null, homeworkAt: homework.get(t.id)?.toISOString() ?? null })),
  }));
  return { lesson, rows, courses, next: status.next };
}

export async function saveLessonSession(clubId: string, lessonId: string, input: SessionInput, complete: boolean): Promise<Result> {
  const lesson = await findLesson(clubId, lessonId);
  if (!lesson) return fail("Ders bulunamadı.");

  let topic = lesson.topic;
  if (input.courseLessonId) {
    const cl = await prisma.courseLesson.findFirst({ where: { id: input.courseLessonId, course: { clubId } }, select: { title: true } });
    if (!cl) return fail("Konu bulunamadı.");
    if (input.courseLessonId !== lesson.courseLessonId) topic = cl.title;
  }
  const notes = input.notes.trim().slice(0, 4000) || null;

  // Öğrenciler bu dersin sınıfında olmalı (ya da daha önce yoklaması alınmış olmalı)
  const [members, existing] = await Promise.all([
    prisma.groupMember.findMany({ where: { groupId: lesson.groupId }, select: { userId: true } }),
    prisma.attendance.findMany({ where: { lessonId }, select: { studentId: true } }),
  ]);
  const allowed = new Set([...members.map((m) => m.userId), ...existing.map((e) => e.studentId)]);
  const rows = input.rows.filter((r) => r.status || r.note.trim());
  for (const r of rows) {
    if (!allowed.has(r.studentId)) return fail("Listede bu sınıfta olmayan bir öğrenci var.");
    if (r.status && !STATUSES.includes(r.status)) return fail("Geçersiz yoklama durumu.");
    if (r.note.length > MAX_EVAL_NOTE) return fail(`Değerlendirme notu en fazla ${MAX_EVAL_NOTE} karakter olabilir.`);
    if (!r.status && r.note.trim()) return fail("Not yazdığın öğrencinin yoklamasını da işaretle.");
  }

  if (complete) {
    if (!rows.some((r) => r.status)) return fail("Dersi tamamlamak için yoklamayı al.");
  }

  await prisma.$transaction([
    // ders yukarıda bu kulüpte bulundu; clubId koşulu yine de eklenir (tek transaction için düz prisma)
    prisma.lesson.updateMany({
      where: { id: lessonId, clubId },
      data: { courseLessonId: input.courseLessonId, topic, notes, ...(complete ? { completedAt: lesson.completedAt ?? new Date() } : {}) },
    }),
    ...rows.map((r) =>
      prisma.attendance.upsert({
        where: { lessonId_studentId: { lessonId, studentId: r.studentId } },
        update: { status: r.status!, note: r.note.trim() || null },
        create: { lessonId, studentId: r.studentId, status: r.status!, note: r.note.trim() || null },
      }),
    ),
  ]);
  return { ok: true, message: complete ? "Ders tamamlandı." : "Taslak kaydedildi." };
}

// Tamamlanmış dersi yeniden taslağa çevir (yanlışlıkla tamamlandıysa)
export async function reopenLesson(clubId: string, lessonId: string): Promise<Result> {
  if (!(await findLesson(clubId, lessonId))) return fail("Ders bulunamadı.");
  await dbForClub(clubId).lesson.update({ where: { id: lessonId }, data: { completedAt: null } });
  return { ok: true, message: "Ders yeniden düzenlemeye açıldı." };
}

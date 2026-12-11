// lib/groups.ts
// Faz 4 iş mantığı: sınıflar, ders programı, yoklama, rapor.
// Kural 1: GroupMember / Attendance'ta clubId yok → her işlemde önce sınıfın/dersin BU kulübe ait
// olduğu dbForClub ile doğrulanır.

import { prisma, dbForClub } from "./tenant-db";
import { AttendanceStatus, Role } from "./constants";
import { addDays, formatTime, isDateKey, isTime, toDateKey, zonedToUtc } from "./time";
import type { Result } from "./members";
import { setGroupCourses } from "./group-courses";

const fail = (error: string): Result => ({ ok: false, error });
const ok = (message: string): Result => ({ ok: true, message });

// Kim bu sınıfı yönetebilir? Yönetici her sınıfı, eğitmen sadece kendi sınıfını.
export type Actor = { userId: string; role: string };
export const canManage = (actor: Actor, group: { coachId: string | null }) =>
  actor.role === Role.ADMIN || (actor.role === Role.COACH && group.coachId === actor.userId);

export async function findGroup(clubId: string, groupId: string) {
  return dbForClub(clubId).group.findFirst({ where: { id: groupId } });
}

// Eğitmen olarak atanabilecekler: bu kulübün aktif eğitmen/yöneticileri
async function validCoach(clubId: string, coachUserId: string | null) {
  if (!coachUserId) return true;
  const m = await dbForClub(clubId).clubMember.findFirst({
    where: { userId: coachUserId, isActive: true, role: { in: [Role.COACH, Role.ADMIN] } },
  });
  return !!m;
}

// ── 4.1 Sınıf CRUD ───────────────────────────────

export type GroupInput = {
  name: string; level: string; description: string; coachId: string;
  capacity?: string; active?: boolean; primaryCourseId?: string; // 23.1
};
export const MAX_CAPACITY = 200;

export async function saveGroup(clubId: string, groupId: string | null, input: GroupInput): Promise<Result> {
  const name = input.name.trim();
  if (name.length < 2) return fail("Sınıf adı en az 2 karakter olmalı.");
  const coachId = input.coachId || null;
  if (!(await validCoach(clubId, coachId))) return fail("Seçilen eğitmen bu kulüpte bulunamadı.");
  // 23.1 kapasite (boş = sınır yok) ve aktif/pasif
  const capText = (input.capacity ?? "").trim();
  const capacity = capText ? Number(capText) : null;
  if (capacity !== null && !(Number.isInteger(capacity) && capacity >= 1 && capacity <= MAX_CAPACITY)) return fail(`Kapasite 1-${MAX_CAPACITY} arası olmalı (ya da boş bırak).`);
  const data = {
    name, level: input.level.trim() || null, description: input.description.trim() || null, coachId, capacity,
    ...(input.active === undefined ? {} : { isActive: input.active }),
  };

  const db = dbForClub(clubId);
  if (groupId) {
    if (!(await findGroup(clubId, groupId))) return fail("Sınıf bulunamadı.");
    await db.group.update({ where: { id: groupId }, data });
    return ok("Sınıf kaydedildi.");
  }
  const created = await db.group.create({ data: { ...data, clubId }, select: { id: true } });
  if (input.primaryCourseId) {
    const r = await setGroupCourses(clubId, created.id, [input.primaryCourseId], input.primaryCourseId);
    if (!r.ok) return fail(`Sınıf oluşturuldu ama müfredat atanamadı: ${r.error}`);
  }
  return ok(`"${name}" sınıfı oluşturuldu.`);
}

export async function deleteGroup(clubId: string, groupId: string): Promise<Result> {
  const group = await findGroup(clubId, groupId);
  if (!group) return fail("Sınıf bulunamadı.");
  // Geçmiş yoklama kayıtları kaybolmasın: dersi olan sınıf silinemez
  const lessons = await dbForClub(clubId).lesson.count({ where: { groupId } });
  if (lessons > 0) return fail(`Bu sınıfın ${lessons} dersi var; yoklama geçmişi kaybolmasın diye silinemez.`);
  await dbForClub(clubId).group.delete({ where: { id: groupId } });
  return ok("Sınıf silindi.");
}

// ── 4.2 Sınıfa öğrenci ekleme / çıkarma / taşıma ──

// 23.1 Sınıf dolu mu? (öğrenci zaten üyeyse sayılmaz)
async function isFull(group: { id: string; capacity: number | null }, userId: string) {
  if (!group.capacity) return false;
  const [count, already] = await Promise.all([
    prisma.groupMember.count({ where: { groupId: group.id } }),
    prisma.groupMember.findUnique({ where: { groupId_userId: { groupId: group.id, userId } } }),
  ]);
  return !already && count >= group.capacity;
}

async function activeStudent(clubId: string, userId: string) {
  return dbForClub(clubId).clubMember.findFirst({ where: { userId, role: Role.STUDENT, isActive: true } });
}

export async function addStudent(clubId: string, groupId: string, userId: string): Promise<Result> {
  const group = await findGroup(clubId, groupId);
  if (!group) return fail("Sınıf bulunamadı.");
  if (!(await activeStudent(clubId, userId))) return fail("Öğrenci bu kulüpte bulunamadı.");
  if (await isFull(group, userId)) return fail(`Sınıf dolu (kapasite ${group.capacity}). Kapasiteyi artır ya da başka sınıf seç.`);
  await prisma.groupMember.upsert({
    where: { groupId_userId: { groupId, userId } },
    update: {},
    create: { groupId, userId },
  });
  return ok("Öğrenci sınıfa eklendi.");
}

export async function removeStudent(clubId: string, groupId: string, userId: string): Promise<Result> {
  if (!(await findGroup(clubId, groupId))) return fail("Sınıf bulunamadı.");
  await prisma.groupMember.deleteMany({ where: { groupId, userId } });
  return ok("Öğrenci sınıftan çıkarıldı.");
}

export async function moveStudent(clubId: string, fromId: string, toId: string, userId: string): Promise<Result> {
  if (fromId === toId) return fail("Aynı sınıf seçildi.");
  const [from, to] = await Promise.all([findGroup(clubId, fromId), findGroup(clubId, toId)]);
  if (!from || !to) return fail("Sınıf bulunamadı.");
  if (!(await activeStudent(clubId, userId))) return fail("Öğrenci bu kulüpte bulunamadı.");
  if (await isFull(to, userId)) return fail(`"${to.name}" dolu (kapasite ${to.capacity}).`);
  await prisma.$transaction([
    prisma.groupMember.deleteMany({ where: { groupId: fromId, userId } }),
    prisma.groupMember.upsert({
      where: { groupId_userId: { groupId: toId, userId } },
      update: {},
      create: { groupId: toId, userId },
    }),
  ]);
  return ok(`Öğrenci "${to.name}" sınıfına taşındı.`);
}

// ── 4.3 Ders programı ───────────────────────────

export type RecurringInput = {
  groupId: string;
  weekday: string; // 0 = Pazartesi
  time: string; // "17:30"
  durationMin: string;
  startDate: string; // "YYYY-MM-DD"
  weeks: string;
  topic: string;
};

export async function createRecurringLessons(clubId: string, tz: string, input: RecurringInput): Promise<Result> {
  if (!(await findGroup(clubId, input.groupId))) return fail("Sınıf bulunamadı.");
  const weekday = Number(input.weekday);
  const duration = Number(input.durationMin);
  const weeks = Number(input.weeks);
  if (!(Number.isInteger(weekday) && weekday >= 0 && weekday <= 6)) return fail("Gün seç.");
  if (!isTime(input.time)) return fail("Saat SS:DD biçiminde olmalı (ör. 17:30).");
  if (!(Number.isInteger(duration) && duration >= 15 && duration <= 480)) return fail("Süre 15-480 dakika olmalı.");
  if (!isDateKey(input.startDate)) return fail("Başlangıç tarihi geçersiz.");
  if (!(Number.isInteger(weeks) && weeks >= 1 && weeks <= 52)) return fail("Hafta sayısı 1-52 olmalı.");

  // Başlangıç tarihinden sonraki ilk seçili gün
  const [y, m, d] = input.startDate.split("-").map(Number);
  const startWd = (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
  const first = addDays(input.startDate, (weekday - startWd + 7) % 7);

  const data = Array.from({ length: weeks }, (_, i) => ({
    clubId,
    groupId: input.groupId,
    startsAt: zonedToUtc(addDays(first, i * 7), input.time, tz),
    durationMin: duration,
    topic: input.topic.trim() || null,
  }));
  await dbForClub(clubId).lesson.createMany({ data });
  return ok(`${weeks} ders oluşturuldu.`);
}

export async function findLesson(clubId: string, lessonId: string) {
  return dbForClub(clubId).lesson.findFirst({
    where: { id: lessonId },
    include: { group: { select: { id: true, name: true, coachId: true } } },
  });
}

export async function updateLesson(clubId: string, lessonId: string, topic: string, notes: string): Promise<Result> {
  if (!(await findLesson(clubId, lessonId))) return fail("Ders bulunamadı.");
  await dbForClub(clubId).lesson.update({
    where: { id: lessonId },
    data: { topic: topic.trim() || null, notes: notes.trim() || null },
  });
  return ok("Ders kaydedildi.");
}

export async function deleteLesson(clubId: string, lessonId: string): Promise<Result> {
  if (!(await findLesson(clubId, lessonId))) return fail("Ders bulunamadı.");
  await dbForClub(clubId).lesson.delete({ where: { id: lessonId } }); // yoklaması da silinir (cascade)
  return ok("Ders iptal edildi.");
}

// ── 4.4 Yoklama ─────────────────────────────────

const STATUSES = Object.values(AttendanceStatus) as string[];

export async function setAttendance(clubId: string, lessonId: string, studentId: string, status: string): Promise<Result> {
  if (!STATUSES.includes(status)) return fail("Geçersiz durum.");
  const lesson = await findLesson(clubId, lessonId);
  if (!lesson) return fail("Ders bulunamadı.");
  // Öğrenci sınıfta olmalı (ya da daha önce yoklaması alınmış olmalı: sonradan sınıftan çıkmış olabilir)
  const [inGroup, existing] = await Promise.all([
    prisma.groupMember.findUnique({ where: { groupId_userId: { groupId: lesson.groupId, userId: studentId } } }),
    prisma.attendance.findUnique({ where: { lessonId_studentId: { lessonId, studentId } } }),
  ]);
  if (!inGroup && !existing) return fail("Öğrenci bu sınıfta değil.");
  await prisma.attendance.upsert({
    where: { lessonId_studentId: { lessonId, studentId } },
    update: { status },
    create: { lessonId, studentId, status },
  });
  return ok("Kaydedildi.");
}

// Dersteki herkesi tek seferde "Var" yap (henüz işaretlenmemiş olanları)
export async function markAllPresent(clubId: string, lessonId: string): Promise<Result> {
  const lesson = await findLesson(clubId, lessonId);
  if (!lesson) return fail("Ders bulunamadı.");
  const [members, done] = await Promise.all([
    prisma.groupMember.findMany({ where: { groupId: lesson.groupId }, select: { userId: true } }),
    prisma.attendance.findMany({ where: { lessonId }, select: { studentId: true } }),
  ]);
  const doneSet = new Set(done.map((a) => a.studentId));
  const todo = members.filter((m) => !doneSet.has(m.userId));
  if (todo.length) {
    await prisma.attendance.createMany({
      data: todo.map((m) => ({ lessonId, studentId: m.userId, status: AttendanceStatus.PRESENT })),
    });
  }
  return ok(`${todo.length} öğrenci "Var" işaretlendi.`);
}

// ── 4.5 Yoklama raporu ──────────────────────────

export type ReportRow = {
  userId: string;
  name: string;
  total: number;
  PRESENT: number;
  LATE: number;
  ABSENT: number;
  EXCUSED: number;
  rate: number | null; // (Var + Geç) / (toplam - İzinli)
};

export async function attendanceReport(
  clubId: string,
  opts: { groupIds: string[]; from: Date; to: Date },
): Promise<ReportRow[]> {
  if (opts.groupIds.length === 0) return [];
  // Sadece bu kulübün dersleri (dbForClub) → onların yoklamaları
  const lessons = await dbForClub(clubId).lesson.findMany({
    where: { groupId: { in: opts.groupIds }, startsAt: { gte: opts.from, lt: opts.to } },
    select: { id: true },
  });
  const rows = await prisma.attendance.findMany({
    where: { lessonId: { in: lessons.map((l) => l.id) } },
    select: { status: true, student: { select: { id: true, name: true } } },
  });
  const map = new Map<string, ReportRow>();
  for (const a of rows) {
    const r = map.get(a.student.id) ?? {
      userId: a.student.id, name: a.student.name, total: 0, PRESENT: 0, LATE: 0, ABSENT: 0, EXCUSED: 0, rate: null,
    };
    r.total++;
    r[a.status as AttendanceStatus]++;
    map.set(a.student.id, r);
  }
  return [...map.values()]
    .map((r) => {
      const counted = r.total - r.EXCUSED;
      return { ...r, rate: counted > 0 ? Math.round(((r.PRESENT + r.LATE) / counted) * 100) : null };
    })
    .sort((a, b) => a.name.localeCompare(b.name, "tr"));
}

// ── 23.2 Dersi şimdi başlat ──
// Sınıfın şu ana yakın (3 saat önce – 2 saat sonra) bir dersi varsa onu açar, yoksa şimdi başlayan bir ders oluşturur.
// weekly: aynı gün ve saatte sonraki haftalara da ders ekler (konu boş; her derste seçilir).
export const START_WINDOW_BEFORE_MIN = 180;
export const START_WINDOW_AFTER_MIN = 120;

export async function startLessonNow(
  clubId: string,
  tz: string,
  input: { groupId: string; courseLessonId: string | null; durationMin: string; weeks: number },
): Promise<Result & { lessonId?: string }> {
  const db = dbForClub(clubId);
  if (!(await findGroup(clubId, input.groupId))) return fail("Sınıf bulunamadı.");
  const duration = Number(input.durationMin || 90);
  if (!(Number.isInteger(duration) && duration >= 15 && duration <= 480)) return fail("Süre 15-480 dakika olmalı.");
  if (!(Number.isInteger(input.weeks) && input.weeks >= 0 && input.weeks <= 52)) return fail("Hafta sayısı 0-52 olmalı.");
  let topic: string | null = null;
  if (input.courseLessonId) {
    const cl = await prisma.courseLesson.findFirst({ where: { id: input.courseLessonId, course: { clubId } }, select: { title: true } });
    if (!cl) return fail("Konu bulunamadı.");
    topic = cl.title;
  }

  const now = new Date();
  const existing = await db.lesson.findFirst({
    where: {
      groupId: input.groupId,
      startsAt: { gte: new Date(now.getTime() - START_WINDOW_BEFORE_MIN * 60_000), lte: new Date(now.getTime() + START_WINDOW_AFTER_MIN * 60_000) },
    },
    orderBy: { startsAt: "asc" },
    select: { id: true, startsAt: true, courseLessonId: true, topic: true },
  });

  let lessonId: string;
  let startsAt: Date;
  if (existing) {
    lessonId = existing.id;
    startsAt = existing.startsAt;
    // Programdaki dersin konusu boşsa seçileni yaz; doluysa dokunma
    if (input.courseLessonId && !existing.courseLessonId) {
      await db.lesson.update({ where: { id: existing.id }, data: { courseLessonId: input.courseLessonId, topic: existing.topic ?? topic } });
    }
  } else {
    startsAt = new Date(Math.floor(now.getTime() / 300_000) * 300_000); // 5 dakikaya yuvarla
    const created = await db.lesson.create({
      data: { clubId, groupId: input.groupId, startsAt, durationMin: duration, courseLessonId: input.courseLessonId, topic },
      select: { id: true },
    });
    lessonId = created.id;
  }

  if (input.weeks > 0) {
    const day = toDateKey(startsAt, tz);
    const time = formatTime(startsAt, tz);
    await db.lesson.createMany({
      data: Array.from({ length: input.weeks }, (_, i) => ({
        clubId, groupId: input.groupId, startsAt: zonedToUtc(addDays(day, (i + 1) * 7), time, tz), durationMin: duration,
      })),
    });
  }
  return { ok: true, message: existing ? "Programdaki ders açıldı." : "Ders başladı.", lessonId };
}

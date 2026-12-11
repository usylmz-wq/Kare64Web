// lib/group-courses.ts — 23.1 Sınıfa müfredat atama (birden çok; biri "ana müfredat").
// Kural 1: GroupCourse'ta clubId yok → sınıf ve müfredatın bu kulübe ait olduğu her işlemde doğrulanır.

import { dbForClub, prisma } from "./tenant-db";
import type { Result } from "./members";
import type { TopicMark } from "./topic-marks";

const fail = (error: string): Result => ({ ok: false, error });
const ok = (message: string): Result => ({ ok: true, message });

export type CourseLink = { courseId: string; isPrimary: boolean };

// Sınıfın müfredatları (ana müfredat önce)
export async function groupCourses(clubId: string, groupId: string) {
  return prisma.groupCourse.findMany({
    where: { groupId, group: { clubId } },
    select: { courseId: true, isPrimary: true, course: { select: { id: true, title: true } } },
    orderBy: [{ isPrimary: "desc" }, { assignedAt: "asc" }],
  });
}

// Bir sınıfın müfredat listesini baştan yaz. primaryId boşsa ilk seçilen ana olur.
export async function setGroupCourses(clubId: string, groupId: string, courseIds: string[], primaryId: string | null): Promise<Result> {
  const db = dbForClub(clubId);
  const group = await db.group.findFirst({ where: { id: groupId }, select: { id: true } });
  if (!group) return fail("Sınıf bulunamadı.");
  const ids = [...new Set(courseIds.filter(Boolean))];
  const valid = ids.length ? await db.course.findMany({ where: { id: { in: ids } }, select: { id: true } }) : [];
  if (valid.length !== ids.length) return fail("Seçilen müfredatlardan biri bu kulüpte bulunamadı.");
  const primary = primaryId && ids.includes(primaryId) ? primaryId : (ids[0] ?? null);

  await prisma.$transaction([
    prisma.groupCourse.deleteMany({ where: { groupId, courseId: { notIn: ids.length ? ids : ["-"] } } }),
    ...ids.map((courseId) =>
      prisma.groupCourse.upsert({
        where: { groupId_courseId: { groupId, courseId } },
        update: { isPrimary: courseId === primary },
        create: { groupId, courseId, isPrimary: courseId === primary },
      }),
    ),
  ]);
  return ok(ids.length ? `${ids.length} müfredat atandı.` : "Sınıfın müfredatı kaldırıldı.");
}

// Toplu atama ekranı: her sınıf için seçimler (sınıflar ve müfredatlar tek seferde doğrulanır)
export async function setManyGroupCourses(clubId: string, rows: { groupId: string; courseIds: string[]; primaryId: string | null }[]): Promise<Result> {
  let changed = 0;
  for (const row of rows) {
    const r = await setGroupCourses(clubId, row.groupId, row.courseIds, row.primaryId);
    if (!r.ok) return r;
    changed++;
  }
  return ok(`${changed} sınıfın müfredatı kaydedildi.`);
}

// Sınıfların ana müfredatı + müfredat başına sınıf sayısı (listeler için)
export async function courseLinksByGroup(clubId: string) {
  const links = await prisma.groupCourse.findMany({
    where: { group: { clubId } },
    select: { groupId: true, courseId: true, isPrimary: true, course: { select: { title: true } } },
    orderBy: [{ isPrimary: "desc" }, { assignedAt: "asc" }],
  });
  const byGroup = new Map<string, { courseId: string; title: string; isPrimary: boolean }[]>();
  for (const l of links) {
    const list = byGroup.get(l.groupId) ?? [];
    list.push({ courseId: l.courseId, title: l.course.title, isPrimary: l.isPrimary });
    byGroup.set(l.groupId, list);
  }
  const countByCourse = new Map<string, number>();
  for (const l of links) countByCourse.set(l.courseId, (countByCourse.get(l.courseId) ?? 0) + 1);
  return { byGroup, countByCourse };
}

// ── 23.2 Sınıfın ders durumu ──
// "İşlendi" = müfredat dersine bağlı ve saati geçmiş Lesson (17.3 ders ilerlemesiyle aynı kural).
export type { TopicMark } from "./topic-marks";
export type CourseStatus = {
  courseId: string;
  title: string;
  isPrimary: boolean;
  topics: { id: string; title: string; mark: TopicMark }[];
  done: number;
};

export async function groupLessonStatus(clubId: string, groupId: string, now = new Date()) {
  const db = dbForClub(clubId);
  const links = await groupCourses(clubId, groupId);
  const [courses, linked] = await Promise.all([
    links.length
      ? db.course.findMany({
          where: { id: { in: links.map((l) => l.courseId) } },
          select: { id: true, lessons: { select: { id: true, title: true }, orderBy: { order: "asc" } } },
        })
      : [],
    db.lesson.findMany({
      where: { groupId, courseLessonId: { not: null } },
      select: { startsAt: true, courseLessonId: true, courseLesson: { select: { title: true, course: { select: { title: true } } } } },
      orderBy: { startsAt: "asc" },
    }),
  ]);
  // Sınıfın müfredatı varsa sadece o müfredatların konuları sayılır (başka müfredattan işlenen ders "son işlenen" olmaz)
  const own = new Set(courses.flatMap((c) => c.lessons.map((t) => t.id)));
  const past = linked.filter((l) => l.startsAt <= now && (own.size === 0 || own.has(l.courseLessonId!)));
  const doneIds = new Set(past.map((l) => l.courseLessonId!));
  const plannedIds = new Set(linked.filter((l) => l.startsAt > now).map((l) => l.courseLessonId!));
  const lastPast = past.at(-1);
  const last = lastPast ? { id: lastPast.courseLessonId!, title: lastPast.courseLesson!.title, course: lastPast.courseLesson!.course.title, at: lastPast.startsAt } : null;

  const statuses: CourseStatus[] = links.map((l) => {
    const lessons = courses.find((c) => c.id === l.courseId)?.lessons ?? [];
    const topics = lessons.map((t) => ({
      ...t,
      mark: (t.id === last?.id ? "last" : doneIds.has(t.id) ? "done" : plannedIds.has(t.id) ? "planned" : null) as TopicMark,
    }));
    return { courseId: l.courseId, title: l.course.title, isPrimary: l.isPrimary, topics, done: topics.filter((t) => t.mark === "done" || t.mark === "last").length };
  });
  const primary = statuses.find((s) => s.isPrimary) ?? statuses[0] ?? null;
  // Sıradaki konu: ana müfredatta henüz işlenmemiş ilk ders
  const next = primary?.topics.find((t) => t.mark !== "done" && t.mark !== "last") ?? null;
  return { statuses, primary, last, next };
}

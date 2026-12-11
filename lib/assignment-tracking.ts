// lib/assignment-tracking.ts
// 17.4 Ödev takip: bir sınıfın öğrencileri × ödevleri tablosu.
// Ödevin türüne göre "tamamlandı" farklı hesaplanır:
//   HOMEWORK/TASK → teslim var mı (Submission)
//   PUZZLES       → ödevdeki bulmacaların kaçı ödev verildikten sonra çözüldü (PuzzleAttempt)
//   LEARN         → dünyadaki seviyelerin kaçı tamamlandı (LearnProgress)
//   COURSE        → müfredat dersinin bölümlerinden kaçı bitti (CourseStepDone)
//   EXAM          → sınav bitti mi, puanı (ExamAttempt)

import { prisma, dbForClub } from "./tenant-db";
import { AssignmentType } from "./constants";
import { assignmentStudents } from "./assignments";
import { classProgress } from "./learn/service";
import { examQuestionCount, examResults } from "./exams";

export type TrackCell =
  | { kind: "submit"; state: "graded" | "submitted" | "missing" | "pending"; late: boolean; score: number | null }
  | { kind: "count"; done: number; total: number };

export const isComplete = (c: TrackCell) => (c.kind === "submit" ? c.state === "graded" || c.state === "submitted" : c.total > 0 && c.done >= c.total);

const MAX_COLUMNS = 15;

// groupId: çağıran tarafta yetkiyle seçilmiş, bu kulübe ait sınıf
// range (21.1 karne): sadece bu aralıkta verilen ödevler (son 15 sınırı yerine en çok 100)
export async function assignmentTracking(clubId: string, groupId: string, range?: { from: Date; to: Date }) {
  const db = dbForClub(clubId);
  const [students, assignments] = await Promise.all([
    assignmentStudents(clubId, groupId),
    db.assignment.findMany({
      where: { OR: [{ groupId }, { groupId: null }], ...(range ? { createdAt: { gte: range.from, lt: range.to } } : {}) }, // sınıfın + kulüp geneli ödevleri
      select: { id: true, title: true, type: true, dueAt: true, maxScore: true, createdAt: true, groupId: true, learnWorldId: true, courseLessonId: true },
      orderBy: { createdAt: "desc" },
      take: range ? 100 : MAX_COLUMNS,
    }),
  ]);
  assignments.reverse(); // eskiden yeniye (soldan sağa)
  const userIds = students.map((s) => s.user.id);
  const ids = assignments.map((a) => a.id);
  const puzzleIds = assignments.filter((a) => a.type === AssignmentType.PUZZLES).map((a) => a.id);
  const hasLearn = assignments.some((a) => a.type === AssignmentType.LEARN);
  const lessonIds = [...new Set(assignments.map((a) => a.courseLessonId).filter((x): x is string => !!x))];

  const examIds = assignments.filter((a) => a.type === AssignmentType.EXAM).map((a) => a.id);
  const [subs, items, learn, courseSteps, exams] = await Promise.all([
    db.submission.findMany({ where: { assignmentId: { in: ids }, studentId: { in: userIds } }, select: { assignmentId: true, studentId: true, submittedAt: true, gradedAt: true, score: true } }),
    // AssignmentPuzzle'ın clubId'si yok: ödev id'leri yukarıda bu kulüpten geldi
    puzzleIds.length ? prisma.assignmentPuzzle.findMany({ where: { assignmentId: { in: puzzleIds } }, select: { assignmentId: true, puzzleId: true } }) : [],
    hasLearn ? classProgress(clubId, userIds) : null,
    // 18.1 Müfredat ödevleri: derslerin bölümleri (CourseStep'te clubId yok → course.clubId ile)
    lessonIds.length ? prisma.courseStep.findMany({ where: { courseLessonId: { in: lessonIds }, courseLesson: { course: { clubId } } }, select: { id: true, courseLessonId: true } }) : [],
    // 21.3 Sınav girişleri
    examIds.length ? Promise.all(examIds.map(async (id) => [id, await examResults(clubId, id)] as const)) : [],
  ]);
  const examMap = new Map(exams);
  // Sınavın en yüksek puanı = soru sayısı (tablo "3/4" gösterir, karne not ortalamasına girer)
  if (examIds.length) {
    const counts = await Promise.all(examIds.map((id) => examQuestionCount(id)));
    examIds.forEach((id, i) => { const a = assignments.find((x) => x.id === id); if (a) a.maxScore = counts[i] || null; });
  }

  // Bulmaca denemeleri: en eski bulmaca ödevinden beri, ödevdeki bulmacalar
  const oldest = assignments.find((a) => a.type === AssignmentType.PUZZLES)?.createdAt;
  const attempts = oldest && items.length
    ? await db.puzzleAttempt.findMany({
        where: { solved: true, createdAt: { gte: oldest }, userId: { in: userIds }, puzzleId: { in: [...new Set(items.map((i) => i.puzzleId))] } },
        select: { userId: true, puzzleId: true, createdAt: true },
      })
    : [];

  const stepDone = courseSteps.length
    ? await db.courseStepDone.findMany({ where: { userId: { in: userIds }, stepId: { in: courseSteps.map((s) => s.id) } }, select: { userId: true, stepId: true } })
    : [];
  const doneSet = new Set(stepDone.map((d) => `${d.userId}:${d.stepId}`));

  const subMap = new Map(subs.map((s) => [`${s.studentId}:${s.assignmentId}`, s]));
  const puzzlesOf = new Map<string, string[]>();
  for (const i of items) puzzlesOf.set(i.assignmentId, [...(puzzlesOf.get(i.assignmentId) ?? []), i.puzzleId]);
  const levelCount = new Map(learn?.worlds.map((w) => [w.id, w._count.levels]) ?? []);
  const now = new Date();

  const cellOf = (studentId: string, a: (typeof assignments)[number]): TrackCell => {
    if (a.type === AssignmentType.PUZZLES) {
      const list = puzzlesOf.get(a.id) ?? [];
      const solved = new Set(attempts.filter((t) => t.userId === studentId && t.createdAt >= a.createdAt).map((t) => t.puzzleId));
      return { kind: "count", done: list.filter((p) => solved.has(p)).length, total: list.length };
    }
    if (a.type === AssignmentType.COURSE) {
      const list = courseSteps.filter((s) => s.courseLessonId === a.courseLessonId);
      return { kind: "count", done: list.filter((s) => doneSet.has(`${studentId}:${s.id}`)).length, total: list.length };
    }
    if (a.type === AssignmentType.EXAM) {
      const e = examMap.get(a.id)?.get(studentId);
      if (e?.finished) return { kind: "submit", state: "graded", late: false, score: e.score };
      return { kind: "submit", state: !e && a.dueAt && a.dueAt < now ? "missing" : "pending", late: false, score: null };
    }
    if (a.type === AssignmentType.LEARN) {
      const c = a.learnWorldId ? learn?.cell.get(`${studentId}:${a.learnWorldId}`) : undefined;
      return { kind: "count", done: c?.done ?? 0, total: a.learnWorldId ? levelCount.get(a.learnWorldId) ?? 0 : 0 };
    }
    const s = subMap.get(`${studentId}:${a.id}`);
    if (s) return { kind: "submit", state: s.gradedAt ? "graded" : "submitted", late: !!a.dueAt && s.submittedAt > a.dueAt, score: s.score };
    return { kind: "submit", state: a.dueAt && a.dueAt < now ? "missing" : "pending", late: false, score: null };
  };

  const rows = students.map((s) => ({ id: s.user.id, name: s.user.name, cells: assignments.map((a) => cellOf(s.user.id, a)) }));
  return { assignments, rows };
}

// 18.4 Eğitmen paneli: sınıf başına son ödevlerin tamamlanma oranı (yüzde; ödev/öğrenci yoksa null)
export async function classCompletion(clubId: string, groupIds: string[]) {
  return Promise.all(
    groupIds.map(async (groupId) => {
      const { assignments, rows } = await assignmentTracking(clubId, groupId);
      const cells = rows.flatMap((r) => r.cells);
      return { groupId, assignments: assignments.length, pct: cells.length ? Math.round((cells.filter(isComplete).length / cells.length) * 100) : null };
    }),
  );
}

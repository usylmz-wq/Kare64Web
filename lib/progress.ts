// lib/progress.ts
// Faz 10: bir öğrencinin bu kulüpteki özeti (veli paneli, ilerleme sayfası, rozetler ortak kullanır).
// Hepsi clubId ile sınırlı; GroupMember/Attendance/Pairing gibi clubId'siz tablolar üst kayıt üzerinden.

import { prisma, dbForClub } from "./tenant-db";
import { AttendanceStatus, Role, TournamentStatus } from "./constants";
import { assignmentWhere } from "./assignments";
import { daysAgo } from "./time";
import { points } from "./tournament/pairing";

export async function attendanceSummary(clubId: string, userId: string, days = 60) {
  const lessons = await dbForClub(clubId).lesson.findMany({
    where: { startsAt: { gte: daysAgo(days), lte: new Date() }, attendance: { some: { studentId: userId } } },
    select: { id: true },
  });
  const rows = await prisma.attendance.findMany({
    where: { studentId: userId, lessonId: { in: lessons.map((l) => l.id) } },
    select: { status: true, lesson: { select: { startsAt: true, group: { select: { name: true } } } } },
    orderBy: { lesson: { startsAt: "desc" } },
  });
  const count = (s: string) => rows.filter((r) => r.status === s).length;
  const counted = rows.length - count(AttendanceStatus.EXCUSED);
  return {
    total: rows.length,
    present: count(AttendanceStatus.PRESENT),
    late: count(AttendanceStatus.LATE),
    absent: count(AttendanceStatus.ABSENT),
    excused: count(AttendanceStatus.EXCUSED),
    rate: counted > 0 ? Math.round(((count(AttendanceStatus.PRESENT) + count(AttendanceStatus.LATE)) / counted) * 100) : null,
    recent: rows.slice(0, 8),
  };
}

export async function assignmentSummary(clubId: string, userId: string) {
  // Öğrencinin gördüğü ödevler = öğrenci görünürlüğü
  const where = await assignmentWhere({ clubId, userId, role: Role.STUDENT });
  const list = await dbForClub(clubId).assignment.findMany({
    where: { AND: [where, { type: { not: "PUZZLES" } }] },
    select: {
      id: true, title: true, dueAt: true, maxScore: true,
      submissions: { where: { studentId: userId }, select: { submittedAt: true, score: true, gradedAt: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 20,
  });
  return list.map((a) => ({ ...a, submission: a.submissions[0] ?? null }));
}

export async function tournamentResults(clubId: string, userId: string) {
  const entries = await prisma.tournamentPlayer.findMany({
    where: { userId, tournament: { clubId } },
    select: {
      score: true, withdrawn: true,
      tournament: { select: { id: true, name: true, status: true, players: { select: { userId: true, score: true, tiebreak1: true, tiebreak2: true } } } },
    },
    orderBy: { tournament: { createdAt: "desc" } },
    take: 10,
  });
  return entries.map((e) => {
    const sorted = [...e.tournament.players].sort((a, b) => b.score - a.score || b.tiebreak1 - a.tiebreak1 || b.tiebreak2 - a.tiebreak2);
    return {
      id: e.tournament.id, name: e.tournament.name, finished: e.tournament.status === TournamentStatus.FINISHED,
      score: e.score, rank: sorted.findIndex((p) => p.userId === userId) + 1, players: sorted.length,
    };
  });
}

export async function ratingHistory(clubId: string, userId: string) {
  return dbForClub(clubId).ratingHistory.findMany({
    where: { userId },
    select: { rating: true, change: true, createdAt: true },
    orderBy: { createdAt: "asc" },
    take: 200,
  });
}

// Rozet/liderlik için oyun sonuçları
export async function gameRecord(clubId: string, userId: string) {
  const games = await dbForClub(clubId).game.findMany({
    where: { status: "FINISHED", OR: [{ whiteId: userId }, { blackId: userId }] },
    select: { whiteId: true, result: true },
  });
  let win = 0, draw = 0, loss = 0;
  for (const g of games) {
    const p = points(g.result);
    if (!p) continue;
    const mine = g.whiteId === userId ? p[0] : p[1];
    if (mine === 1) win++; else if (mine === 0.5) draw++; else loss++;
  }
  return { win, draw, loss, total: win + draw + loss };
}

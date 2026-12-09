// lib/badges.ts
// 10.4 Rozetler: ayrı tablo yok, mevcut verilerden hesaplanır (bulmaca, oyun, turnuva, yoklama, ödev).
// Yeni rozet eklemek = BADGES listesine bir satır.

import { dbForClub } from "./tenant-db";
import { Role } from "./constants";
import { visibleGroupIds } from "./visibility";
import { attendanceSummary, gameRecord, tournamentResults } from "./progress";
import type { Viewer } from "./content";

type Stats = { solved: number; wins: number; champion: number; attendRate: number | null; attendTotal: number; submitted: number };

const BADGES: { id: string; icon: string; name: string; desc: string; progress: (s: Stats) => [number, number] }[] = [
  { id: "puzzle1", icon: "🧩", name: "İlk bulmaca", desc: "1 bulmaca çöz", progress: (s) => [s.solved, 1] },
  { id: "puzzle50", icon: "🎯", name: "Bulmaca avcısı", desc: "50 bulmaca çöz", progress: (s) => [s.solved, 50] },
  { id: "puzzle200", icon: "🧠", name: "Bulmaca ustası", desc: "200 bulmaca çöz", progress: (s) => [s.solved, 200] },
  { id: "win1", icon: "♟️", name: "İlk galibiyet", desc: "Bir canlı oyun kazan", progress: (s) => [s.wins, 1] },
  { id: "win10", icon: "⚔️", name: "Savaşçı", desc: "10 canlı oyun kazan", progress: (s) => [s.wins, 10] },
  { id: "champ", icon: "🏆", name: "Şampiyon", desc: "Bir turnuvayı birinci bitir", progress: (s) => [s.champion, 1] },
  { id: "regular", icon: "📅", name: "Düzenli", desc: "Son 60 günde en az 8 derste %90 devam", progress: (s) => [s.attendTotal >= 8 && (s.attendRate ?? 0) >= 90 ? 1 : 0, 1] },
  { id: "homework10", icon: "📚", name: "Ödev yıldızı", desc: "10 ödev teslim et", progress: (s) => [s.submitted, 10] },
];

export async function studentBadges(clubId: string, userId: string) {
  const db = dbForClub(clubId);
  const [solved, games, tours, attend, submitted] = await Promise.all([
    db.puzzleAttempt.findMany({ where: { userId, solved: true }, select: { puzzleId: true }, distinct: ["puzzleId"] }),
    gameRecord(clubId, userId),
    tournamentResults(clubId, userId),
    attendanceSummary(clubId, userId, 60),
    db.submission.count({ where: { studentId: userId } }),
  ]);
  const s: Stats = {
    solved: solved.length, wins: games.win, champion: tours.filter((t) => t.finished && t.rank === 1).length,
    attendRate: attend.rate, attendTotal: attend.total, submitted,
  };
  return BADGES.map((b) => {
    const [cur, goal] = b.progress(s);
    return { id: b.id, icon: b.icon, name: b.name, desc: b.desc, earned: cur >= goal, current: Math.min(cur, goal), goal };
  });
}

// Bu kişi bu öğrencinin ilerlemesini görebilir mi? (kendisi, yönetici, sınıfının eğitmeni, velisi)
export async function canViewStudent(v: Viewer, studentId: string) {
  const db = dbForClub(v.clubId);
  const student = await db.clubMember.findFirst({ where: { userId: studentId, role: Role.STUDENT } });
  if (!student) return false;
  if (studentId === v.userId || v.role === Role.ADMIN) return true;
  if (v.role === Role.COACH) {
    const groups = await visibleGroupIds(v.clubId, v.userId, v.role);
    return !!(await db.group.findFirst({ where: { id: { in: groups }, members: { some: { userId: studentId } } } }));
  }
  if (v.role === Role.PARENT) {
    return !!(await db.clubMember.findFirst({ where: { userId: studentId, user: { parentLinks: { some: { parentId: v.userId } } } } }));
  }
  return false;
}

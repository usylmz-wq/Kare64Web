// lib/certificates.ts
// 21.2 Sertifikalar: şemada ayrı kayıt yok, hak edilen sertifikalar her seferinde hesaplanır.
//   COURSE     → müfredatın (Course) bütün bölümlerini bitirdi (CourseStepDone)
//   TOURNAMENT → biten turnuvada ilk 3'e girdi (çekilmediyse)
// Kural 1: Course/Tournament'ta clubId var; CourseStep/TournamentPlayer üst kayıt üzerinden bu kulüpte aranır.

import { prisma, dbForClub } from "./tenant-db";
import { TournamentStatus } from "./constants";

export const CertKind = { COURSE: "course", TOURNAMENT: "tournament" } as const;
export type CertKind = (typeof CertKind)[keyof typeof CertKind];
export const isCertKind = (k: string): k is CertKind => k === CertKind.COURSE || k === CertKind.TOURNAMENT;

export type Certificate = {
  kind: CertKind;
  id: string; // courseId veya tournamentId
  title: string; // müfredat / turnuva adı
  rank: number | null; // turnuva derecesi
  players: number | null;
  date: Date;
};

const MAX_RANK = 3;

export async function studentCertificates(clubId: string, studentId: string): Promise<Certificate[]> {
  const [courses, entries] = await Promise.all([
    dbForClub(clubId).course.findMany({
      select: { id: true, title: true, lessons: { select: { steps: { select: { id: true } } } } },
    }),
    prisma.tournamentPlayer.findMany({
      where: { userId: studentId, withdrawn: false, tournament: { clubId, status: TournamentStatus.FINISHED } },
      select: {
        tournament: {
          select: { id: true, name: true, startsAt: true, createdAt: true, players: { select: { userId: true, score: true, tiebreak1: true, tiebreak2: true } } },
        },
      },
    }),
  ]);

  // Müfredat: bütün bölümleri bitmiş olanlar; tarih = son bitirilen bölüm
  const stepIds = courses.flatMap((c) => c.lessons.flatMap((l) => l.steps.map((s) => s.id)));
  const done = stepIds.length
    ? await dbForClub(clubId).courseStepDone.findMany({ where: { userId: studentId, stepId: { in: stepIds } }, select: { stepId: true, createdAt: true } })
    : [];
  const doneAt = new Map(done.map((d) => [d.stepId, d.createdAt]));
  const list: Certificate[] = [];
  for (const c of courses) {
    const ids = c.lessons.flatMap((l) => l.steps.map((s) => s.id));
    if (ids.length === 0 || !ids.every((id) => doneAt.has(id))) continue;
    const last = Math.max(...ids.map((id) => doneAt.get(id)!.getTime()));
    list.push({ kind: CertKind.COURSE, id: c.id, title: c.title, rank: null, players: null, date: new Date(last) });
  }

  // Turnuva: ilk 3 (puan, Buchholz, Sonneborn-Berger sırası, puan tablosuyla aynı); turnuvadan çekilene sertifika yok
  for (const e of entries) {
    const t = e.tournament;
    const sorted = [...t.players].sort((a, b) => b.score - a.score || b.tiebreak1 - a.tiebreak1 || b.tiebreak2 - a.tiebreak2);
    const rank = sorted.findIndex((p) => p.userId === studentId) + 1;
    if (rank < 1 || rank > MAX_RANK) continue;
    list.push({ kind: CertKind.TOURNAMENT, id: t.id, title: t.name, rank, players: sorted.length, date: t.startsAt ?? t.createdAt });
  }

  return list.sort((a, b) => b.date.getTime() - a.date.getTime());
}

export async function findCertificate(clubId: string, studentId: string, kind: CertKind, id: string) {
  return (await studentCertificates(clubId, studentId)).find((c) => c.kind === kind && c.id === id) ?? null;
}

// Sertifika metni (liste ve sertifika sayfası ortak)
export function certificateReason(c: Certificate) {
  return c.kind === CertKind.COURSE
    ? { line: `“${c.title}” eğitim programını başarıyla tamamladığı için`, short: "Eğitim programı tamamlandı" }
    : { line: `“${c.title}” turnuvasında ${c.rank}. olduğu için`, short: `Turnuva derecesi: ${c.rank}.` };
}

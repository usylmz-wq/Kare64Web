import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { getClubDb, getViewer } from "@/lib/auth";
import { Role } from "@/lib/constants";
import { attendanceSummary, gameRecord, ratingHistory, tournamentResults } from "@/lib/progress";
import { canViewStudent, studentBadges } from "@/lib/badges";
import { puzzleStats } from "@/lib/puzzles";
import { formatDate } from "@/lib/time";
import { RatingChart } from "@/components/rating-chart";
import { Loading, PageTitle, Section, secondaryButtonClass } from "../ui";

export const metadata: Metadata = { title: "İlerleme — Kare64" };
type Search = Promise<{ ogrenci?: string }>;

// 10.3 Öğrenci ilerleme sayfası: puan grafiği, bulmaca, devam, oyunlar, rozetler
export default function ProgressPage({ searchParams }: { searchParams: Search }) {
  return (
    <div className="mx-auto max-w-4xl">
      <Suspense fallback={<Loading />}>
        <Progress searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Progress({ searchParams }: { searchParams: Search }) {
  const v = await getViewer();
  const { ogrenci } = await searchParams;
  const studentId = ogrenci ?? v.userId;
  if (!(await canViewStudent(v, studentId))) {
    return <p className="text-sm text-zinc-500">{v.role === Role.STUDENT ? "Öğrenci bulunamadı." : "Bir öğrenci seç (Üyeler, Sınıflar veya Çocuğum sayfasından)."}</p>;
  }
  const db = await getClubDb();
  const [member, history, attend, puzzles, games, tours, badges] = await Promise.all([
    db.clubMember.findFirst({ where: { userId: studentId }, select: { rating: true, user: { select: { name: true } } } }),
    ratingHistory(v.clubId, studentId),
    attendanceSummary(v.clubId, studentId, 60),
    puzzleStats(v.clubId, studentId),
    gameRecord(v.clubId, studentId),
    tournamentResults(v.clubId, studentId),
    studentBadges(v.clubId, studentId),
  ]);
  const start = history.length ? history[0].rating - history[0].change : member?.rating ?? 1200;
  const points = history.map((h) => ({ rating: h.rating, change: h.change, date: formatDate(h.createdAt, v.tz, false) }));
  const tile = (label: string, value: string | number, sub?: string) => (
    <div className="rounded-xl border border-zinc-200 bg-white shadow-sm dark:bg-zinc-900 p-4 dark:border-zinc-800">
      <p className="text-sm text-zinc-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
      {sub && <p className="text-xs text-zinc-500">{sub}</p>}
    </div>
  );

  return (
    <>
      <PageTitle title={studentId === v.userId ? "İlerlemem" : member?.user.name ?? "İlerleme"} sub="Son 60 gün yoklama · tüm zamanlar oyun ve bulmaca" action={<Link href={studentId === v.userId ? "/karne" : `/karne?ogrenci=${studentId}`} className={secondaryButtonClass}>📄 Gelişim karnesi</Link>} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {tile("Kulüp puanı", member?.rating ?? "—", history.length ? `${history.length} puanlı oyun` : undefined)}
        {tile("Oyunlar", `${games.win}G ${games.draw}B ${games.loss}M`)}
        {tile("Bulmaca", puzzles.uniqueSolved, puzzles.rate !== null ? `%${puzzles.rate} başarı` : undefined)}
        {tile("Devam", attend.rate === null ? "—" : `%${attend.rate}`, `${attend.total} ders`)}
      </div>

      <Section title="Kulüp puanı">
        {points.length === 0 ? (
          <p className="text-sm text-zinc-500">Henüz puanlı oyun yok.</p>
        ) : (
          <>
            <RatingChart points={points} start={start} />
            {/* Tablo görünümü (erişilebilirlik): son değişimler */}
            <details className="mt-3 text-sm">
              <summary className="cursor-pointer text-zinc-500">Tablo olarak göster</summary>
              <table className="mt-2 w-full max-w-sm text-left">
                <thead className="text-xs text-zinc-500"><tr><th className="py-1">Tarih</th><th className="py-1 text-right">Puan</th><th className="py-1 text-right">Değişim</th></tr></thead>
                <tbody>
                  {[...points].reverse().slice(0, 20).map((p, i) => (
                    <tr key={i}><td className="py-0.5">{p.date}</td><td className="py-0.5 text-right tabular-nums">{p.rating}</td><td className="py-0.5 text-right tabular-nums">{p.change > 0 ? "+" : ""}{p.change}</td></tr>
                  ))}
                </tbody>
              </table>
            </details>
          </>
        )}
      </Section>

      <Section title="Rozetler">
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {badges.map((b) => (
            <li key={b.id} className={`rounded-xl border p-3 text-center ${b.earned ? "border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/30" : "border-zinc-200 opacity-60 dark:border-zinc-800"}`}>
              <p className={`text-3xl ${b.earned ? "" : "grayscale"}`} aria-hidden>{b.icon}</p>
              <p className="mt-1 text-sm font-medium">{b.name}</p>
              <p className="text-xs text-zinc-500">{b.earned ? "Kazanıldı ✓" : `${b.current}/${b.goal} · ${b.desc}`}</p>
            </li>
          ))}
        </ul>
      </Section>

      <div className="grid gap-x-6 md:grid-cols-2">
        <Section title="Son yoklamalar">
          {attend.recent.length === 0 ? <p className="text-sm text-zinc-500">Kayıt yok.</p> : (
            <ul className="flex flex-col gap-1 text-sm">
              {attend.recent.map((a, i) => (
                <li key={i} className="flex justify-between"><span>{formatDate(a.lesson.startsAt, v.tz, false)} · {a.lesson.group.name}</span><span>{({ PRESENT: "Var", ABSENT: "Yok", LATE: "Geç", EXCUSED: "İzinli" } as Record<string, string>)[a.status]}</span></li>
              ))}
            </ul>
          )}
        </Section>
        <Section title="Turnuvalar">
          {tours.length === 0 ? <p className="text-sm text-zinc-500">Turnuva yok.</p> : (
            <ul className="flex flex-col gap-1 text-sm">
              {tours.map((t) => (
                <li key={t.id} className="flex justify-between">
                  <Link href={`/turnuvalar/${t.id}`} className="hover:underline">{t.name}</Link>
                  <span className="tabular-nums">{t.score} puan · {t.rank}/{t.players}{t.finished ? "" : " (sürüyor)"}</span>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>
    </>
  );
}

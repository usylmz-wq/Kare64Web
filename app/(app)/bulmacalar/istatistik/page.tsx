import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { getClubDb, getViewer } from "@/lib/auth";
import { Role } from "@/lib/constants";
import { puzzleStats, themeLabel } from "@/lib/puzzles";
import { visibleGroupIds } from "@/lib/visibility";
import { formatDate } from "@/lib/time";
import { Loading, PageTitle, Section } from "../../ui";

export const metadata: Metadata = { title: "Bulmaca istatistikleri — Kare64" };
type Search = Promise<{ ogrenci?: string }>;

// 7.6 Bulmaca istatistikleri: öğrenci kendini, eğitmen/yönetici kendi öğrencilerini görür
export default function StatsPage({ searchParams }: { searchParams: Search }) {
  return (
    <div className="mx-auto max-w-4xl">
      <Suspense fallback={<Loading />}>
        <Stats searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Stats({ searchParams }: { searchParams: Search }) {
  const v = await getViewer();
  const db = await getClubDb();
  const { ogrenci } = await searchParams;
  const isStaff = v.role === Role.ADMIN || v.role === Role.COACH;

  // Eğitmen/yönetici: görebildiği sınıflardaki öğrenciler (veya tüm kulüp öğrencileri — yönetici)
  const students = isStaff
    ? await db.clubMember.findMany({
        where: {
          role: Role.STUDENT,
          isActive: true,
          ...(v.role === Role.ADMIN ? {} : { user: { memberships: { some: { groupId: { in: await visibleGroupIds(v.clubId, v.userId, v.role) } } } } }),
        },
        select: { user: { select: { id: true, name: true } } },
        orderBy: { user: { name: "asc" } },
      })
    : [];

  const targetId = isStaff && ogrenci && students.some((s) => s.user.id === ogrenci) ? ogrenci : isStaff ? null : v.userId;
  const target = targetId ? await puzzleStats(v.clubId, targetId) : null;
  const targetName = targetId === v.userId ? "Senin" : students.find((s) => s.user.id === targetId)?.user.name;

  // Eğitmen özet tablosu
  const summary = isStaff
    ? await db.puzzleAttempt.groupBy({
        by: ["userId", "solved"],
        where: { userId: { in: students.map((s) => s.user.id) } },
        _count: true,
      })
    : [];

  return (
    <>
      <PageTitle title="Bulmaca istatistikleri" back={["/bulmacalar", "Bulmacalar"]} sub={target ? `${targetName} istatistiklerin` : "Öğrencilerin"} />

      {isStaff && (
        <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white shadow-sm dark:bg-zinc-900 dark:border-zinc-800">
          <table className="w-full text-left text-sm">
            <thead className="bg-zinc-50 text-xs uppercase text-zinc-500 dark:bg-zinc-900">
              <tr><th className="px-4 py-2">Öğrenci</th><th className="px-4 py-2 text-right">Deneme</th><th className="px-4 py-2 text-right">Çözülen</th><th className="px-4 py-2 text-right">Başarı</th></tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {students.map((s) => {
                const ok = summary.find((x) => x.userId === s.user.id && x.solved)?._count ?? 0;
                const bad = summary.find((x) => x.userId === s.user.id && !x.solved)?._count ?? 0;
                return (
                  <tr key={s.user.id} className={s.user.id === targetId ? "bg-zinc-50 dark:bg-zinc-900" : ""}>
                    <td className="px-4 py-2"><Link href={`?ogrenci=${s.user.id}`} className="font-medium hover:underline">{s.user.name}</Link></td>
                    <td className="px-4 py-2 text-right tabular-nums">{ok + bad}</td>
                    <td className="px-4 py-2 text-right tabular-nums">{ok}</td>
                    <td className="px-4 py-2 text-right tabular-nums">{ok + bad ? `%${Math.round((ok / (ok + bad)) * 100)}` : "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {target && (
        <>
          {isStaff && <h2 className="mt-8 text-lg font-semibold">{targetName}</h2>}
          <div className="mt-4 grid grid-cols-3 gap-3">
            {[["Deneme", target.total], ["Çözülen bulmaca", target.uniqueSolved], ["Başarı", target.rate === null ? "—" : `%${target.rate}`]].map(([l, n]) => (
              <div key={l} className="rounded-xl border border-zinc-200 bg-white shadow-sm dark:bg-zinc-900 p-4 dark:border-zinc-800">
                <p className="text-sm text-zinc-500">{l}</p>
                <p className="mt-1 text-2xl font-semibold tabular-nums">{n}</p>
              </div>
            ))}
          </div>
          <Section title="Temaya göre">
            {target.themes.length === 0 ? (
              <p className="text-sm text-zinc-500">Henüz deneme yok.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {target.themes.slice(0, 15).map((t) => (
                  <li key={t.theme} className="text-sm">
                    <div className="flex justify-between"><span>{themeLabel(t.theme)}</span><span className="tabular-nums text-zinc-500">{t.solved}/{t.total} · %{t.rate}</span></div>
                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                      <div className="h-full rounded-full bg-zinc-900 dark:bg-zinc-100" style={{ width: `${t.rate}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Section>
          <Section title="Son denemeler">
            <ul className="flex flex-col gap-1 text-sm">
              {target.recent.map((a, i) => (
                <li key={i} className="flex justify-between">
                  <span>{a.solved ? "✓" : "✗"} Zorluk {a.puzzle.rating} · {a.puzzle.themes.slice(0, 2).map((t) => themeLabel(t.theme)).join(", ")}</span>
                  <span className="text-zinc-500">{formatDate(a.createdAt, v.tz, false)}</span>
                </li>
              ))}
            </ul>
          </Section>
        </>
      )}
    </>
  );
}

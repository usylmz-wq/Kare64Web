import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { getClubDb, getViewer } from "@/lib/auth";
import { Role } from "@/lib/constants";
import { formatDate } from "@/lib/time";
import { Loading, PageTitle, Section } from "../ui";

export const metadata: Metadata = { title: "Ders ilerlemesi — Kare64" };
type Search = Promise<{ sinif?: string }>;

// 17.3 Ders ilerlemesi: bir sınıfta müfredatın hangi dersleri işlendi?
// Ayrı tablo yok: ders programındaki ders (Lesson) bir müfredat dersine bağlıysa (courseLessonId)
//   tarihi geçmiş → "işlendi", gelecekte → "planlandı".
export default function CourseProgressPage({ searchParams }: { searchParams: Search }) {
  return (
    <div className="mx-auto max-w-4xl">
      <PageTitle title="Ders ilerlemesi" sub="Sınıfında müfredatın neresindesin? Dersi ders programındaki derse bağlayınca burada işaretlenir." />
      <Suspense fallback={<Loading />}>
        <Progress searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

type Status = { done: Date[]; planned: Date[]; lessonId: string | null };

async function Progress({ searchParams }: { searchParams: Search }) {
  const v = await getViewer([Role.ADMIN, Role.COACH]);
  const db = await getClubDb();
  const { sinif } = await searchParams;
  const now = new Date();

  const [groups, courses] = await Promise.all([
    db.group.findMany({ where: v.role === Role.ADMIN ? {} : { coachId: v.userId }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    db.course.findMany({
      select: { id: true, title: true, lessons: { select: { id: true, title: true }, orderBy: { order: "asc" } } },
      orderBy: [{ order: "asc" }, { createdAt: "asc" }],
    }),
  ]);
  if (groups.length === 0) return <p className="text-sm text-zinc-500">{v.role === Role.ADMIN ? "Henüz sınıf yok." : "Henüz eğitmeni olduğun bir sınıf yok."}</p>;
  if (courses.length === 0) return <p className="text-sm text-zinc-500">Henüz müfredat yok. <Link href="/mufredat" className="text-brand underline">Müfredat hazırla</Link></p>;

  const selected = groups.find((g) => g.id === sinif) ?? groups[0];
  // Seçili sınıfın müfredata bağlı dersleri (Lesson kulübe kilitli; sınıf yukarıda yetkiyle seçildi)
  const scheduled = await db.lesson.findMany({
    where: { groupId: selected.id, courseLessonId: { not: null } },
    select: { id: true, startsAt: true, courseLessonId: true },
    orderBy: { startsAt: "asc" },
  });
  const status = new Map<string, Status>();
  for (const l of scheduled) {
    const s = status.get(l.courseLessonId!) ?? { done: [], planned: [], lessonId: null };
    if (l.startsAt < now) s.done.push(l.startsAt);
    else {
      s.planned.push(l.startsAt);
      s.lessonId ??= l.id; // en yakın planlı ders → bağlantı
    }
    status.set(l.courseLessonId!, s);
  }

  return (
    <>
      <div className="mb-2 flex flex-wrap gap-2">
        {groups.map((g) => (
          <Link
            key={g.id}
            href={`/ders-ilerlemesi?sinif=${g.id}`}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium ${g.id === selected.id ? "bg-brand text-white" : "border border-zinc-300 bg-white hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:bg-zinc-800"}`}
          >
            {g.name}
          </Link>
        ))}
      </div>

      {courses.map((c) => {
        const total = c.lessons.length;
        const done = c.lessons.filter((l) => status.get(l.id)?.done.length).length;
        const pct = total ? Math.round((done / total) * 100) : 0;
        return (
          <Section key={c.id} title={c.title}>
            <div className="flex items-center gap-3">
              <div className="h-2.5 flex-1 rounded-full bg-zinc-100 dark:bg-zinc-800" role="img" aria-label={`${done}/${total} ders işlendi`}>
                <div className="h-full rounded-full bg-brand" style={{ width: `${pct}%` }} />
              </div>
              <span className="shrink-0 text-sm font-semibold tabular-nums">{done}/{total} · %{pct}</span>
            </div>
            {total === 0 ? (
              <p className="mt-3 text-sm text-zinc-500">Bu müfredatta ders yok.</p>
            ) : (
              <ol className="mt-4 flex flex-col divide-y divide-zinc-100 dark:divide-zinc-800">
                {c.lessons.map((l, i) => {
                  const s = status.get(l.id);
                  const isDone = !!s?.done.length;
                  const isPlanned = !isDone && !!s?.planned.length;
                  return (
                    <li key={l.id} className="flex items-center gap-3 py-2 text-sm">
                      <span className={`grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold ${isDone ? "bg-brand text-white" : isPlanned ? "bg-brand/15 text-brand" : "bg-zinc-100 text-zinc-400 dark:bg-zinc-800"}`}>
                        {isDone ? "✓" : i + 1}
                      </span>
                      <Link href={`/mufredat/ders/${l.id}`} className={`min-w-0 flex-1 truncate hover:underline ${isDone ? "font-medium" : ""}`}>{l.title}</Link>
                      <span className="shrink-0 text-xs text-zinc-500">
                        {isDone
                          ? `İşlendi · ${formatDate(s!.done.at(-1)!, v.tz, false)}${s!.done.length > 1 ? ` (${s!.done.length} kez)` : ""}`
                          : isPlanned
                            ? <Link href={`/dersler/${s!.lessonId}`} className="text-brand hover:underline">Planlandı · {formatDate(s!.planned[0], v.tz, false)}</Link>
                            : "Henüz işlenmedi"}
                      </span>
                    </li>
                  );
                })}
              </ol>
            )}
          </Section>
        );
      })}
    </>
  );
}

import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { getClubDb, getCurrentUser, requireRole } from "@/lib/auth";
import { Role } from "@/lib/constants";
import { visibleGroupIds } from "@/lib/visibility";
import { addDays, formatDate, formatTime, toDateKey, zonedToUtc } from "@/lib/time";
import { Empty, Loading, PageTitle, Section, secondaryButtonClass } from "../ui";

export const metadata: Metadata = { title: "Yoklama — Kare64" };

// 4.4 Yoklama: bugünkü ve son 7 günün dersleri → tıkla, yoklama al
export default function AttendancePage() {
  return (
    <div className="mx-auto max-w-3xl">
      <Suspense fallback={<Loading />}>
        <Lessons />
      </Suspense>
    </div>
  );
}

async function Lessons() {
  const club = await requireRole([Role.ADMIN, Role.COACH]);
  const me = await getCurrentUser();
  const tz = club.timezone;
  const db = await getClubDb();
  const groupIds = await visibleGroupIds(club.clubId, me.id, club.role);
  const today = toDateKey(new Date(), tz);

  const lessons = await db.lesson.findMany({
    where: {
      groupId: { in: groupIds },
      startsAt: { gte: zonedToUtc(addDays(today, -7), "00:00", tz), lt: zonedToUtc(addDays(today, 1), "00:00", tz) },
    },
    select: {
      id: true, startsAt: true,
      group: { select: { name: true, _count: { select: { members: true } } } },
      _count: { select: { attendance: true } },
    },
    orderBy: { startsAt: "desc" },
  });
  const todays = lessons.filter((l) => toDateKey(l.startsAt, tz) === today);
  const past = lessons.filter((l) => toDateKey(l.startsAt, tz) !== today);

  const row = (l: (typeof lessons)[number]) => {
    const done = l._count.attendance;
    const total = l.group._count.members;
    return (
      <li key={l.id}>
        <Link href={`/dersler/${l.id}`} className="flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-900">
          <span>
            <span className="font-medium">{l.group.name}</span>
            <span className="block text-zinc-500">{formatDate(l.startsAt, tz)} · {formatTime(l.startsAt, tz)}</span>
          </span>
          <span className={done === 0 ? "text-amber-600 dark:text-amber-400" : done < total ? "text-zinc-500" : "text-green-700 dark:text-green-400"}>
            {done === 0 ? "Yoklama alınmadı" : `${done}/${total}`}
          </span>
        </Link>
      </li>
    );
  };

  return (
    <>
      <PageTitle
        title="Yoklama"
        action={<Link href="/yoklama/rapor" className={secondaryButtonClass}>Yoklama raporu</Link>}
      />
      <Section title="Bugün">
        {todays.length ? <ul className="-mx-3">{todays.map(row)}</ul> : <Empty>Bugün ders yok.</Empty>}
      </Section>
      <Section title="Son 7 gün">
        {past.length ? <ul className="-mx-3">{past.map(row)}</ul> : <Empty>Ders yok.</Empty>}
      </Section>
    </>
  );
}

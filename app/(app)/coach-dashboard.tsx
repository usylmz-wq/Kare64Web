// 16.1 Antrenör ana sayfası: hızlı işlem kartları, sayaçlar, haftalık ders grafiği,
// sınıflara göre öğrenci, bugünkü dersler ve yaklaşan ödevler.
// Sunucu bileşeni: veriyi kendisi çeker, grafikler düz HTML/CSS (paket yok).

import type { ReactNode } from "react";
import Link from "next/link";
import { getClubDb, getViewer } from "@/lib/auth";
import { AssignmentType, Role } from "@/lib/constants";
import { addDays, formatDate, formatTime, mondayOf, toDateKey, zonedToUtc } from "@/lib/time";
import { Icon } from "./icons";

type IconName = Parameters<typeof Icon>[0]["name"];

// Tailwind sınıfları tam yazılmalı (dinamik birleştirme derlemede görünmez)
const ACTIONS: { href: string; title: string; sub: string; icon: IconName; color: string }[] = [
  { href: "/bulmacalar", title: "Bulmaca Çöz", sub: "Sınıfla tahtada", icon: "puzzle", color: "bg-amber-500" },
  { href: "/odevler", title: "Ödevler", sub: "Ver ve takip et", icon: "check", color: "bg-emerald-500" },
  { href: "/yoklama", title: "Yoklama", sub: "Derse kim geldi", icon: "users", color: "bg-sky-500" },
  { href: "/ders-programi", title: "Program", sub: "Haftalık dersler", icon: "calendar", color: "bg-teal-500" },
  { href: "/turnuvalar", title: "Turnuva", sub: "Sınıf turnuvası aç", icon: "trophy", color: "bg-rose-500" },
  { href: "/ogren/ilerleme", title: "Öğrenme Yolu", sub: "Kim nerede kaldı", icon: "learn", color: "bg-indigo-500" },
  { href: "/analiz", title: "Analiz", sub: "Stockfish tahtası", icon: "chart", color: "bg-violet-500" },
  { href: "/oyna", title: "Canlı Oyun", sub: "Öğrencilerle oyna", icon: "game", color: "bg-orange-500" },
];

const DAY_SHORT = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];
// Not verilmesi gereken ödev türleri (bulmaca ve öğrenme yolu otomatik tamamlanır)
const GRADED_TYPES = [AssignmentType.HOMEWORK, AssignmentType.TASK];

export async function CoachDashboard() {
  const v = await getViewer([Role.COACH]);
  const db = await getClubDb();
  const tz = v.tz;
  const today = toDateKey(new Date(), tz);
  const monday = mondayOf(today);
  const weekStart = zonedToUtc(monday, "00:00", tz);
  const weekEnd = zonedToUtc(addDays(monday, 7), "00:00", tz);
  const now = new Date();

  // Eğitmenin sınıfları (kural 1: GroupMember'a sınıf üzerinden eriş)
  const groups = await db.group.findMany({
    where: { coachId: v.userId },
    select: { id: true, name: true, members: { select: { userId: true } } },
    orderBy: { name: "asc" },
  });
  const groupIds = groups.map((g) => g.id);
  // Eğitmenin gördüğü ödevler: kendi sınıflarına verilenler + kendi oluşturdukları
  const myAssignments = { OR: [{ groupId: { in: groupIds } }, { createdById: v.userId }] };

  const [weekLessons, pendingCount, upcoming] = await Promise.all([
    db.lesson.findMany({
      where: { groupId: { in: groupIds }, startsAt: { gte: weekStart, lt: weekEnd } },
      select: {
        id: true, startsAt: true, durationMin: true, topic: true,
        group: { select: { name: true } },
        _count: { select: { attendance: true } },
      },
      orderBy: { startsAt: "asc" },
    }),
    db.submission.count({
      where: { gradedAt: null, assignment: { ...myAssignments, type: { in: GRADED_TYPES } } },
    }),
    db.assignment.findMany({
      where: { ...myAssignments, dueAt: { gte: now, lt: new Date(now.getTime() + 7 * 86_400_000) } },
      select: {
        id: true, title: true, dueAt: true,
        group: { select: { name: true, _count: { select: { members: true } } } },
        _count: { select: { submissions: true } },
      },
      orderBy: { dueAt: "asc" },
      take: 5,
    }),
  ]);

  const studentCount = new Set(groups.flatMap((g) => g.members.map((m) => m.userId))).size;
  const perDay = DAY_SHORT.map((label, i) => ({
    label,
    today: addDays(monday, i) === today,
    count: weekLessons.filter((l) => toDateKey(l.startsAt, tz) === addDays(monday, i)).length,
  }));
  const todayLessons = weekLessons.filter((l) => toDateKey(l.startsAt, tz) === today);

  return (
    <div className="flex flex-col gap-6">
      {/* Hızlı işlemler */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {ACTIONS.map((a) => (
          <Link
            key={a.href}
            href={a.href}
            className="flex items-center gap-3 rounded-xl border border-zinc-200 p-3 transition hover:-translate-y-0.5 hover:border-zinc-400 hover:shadow-sm dark:border-zinc-800 dark:hover:border-zinc-600"
          >
            <span className={`grid size-10 shrink-0 place-items-center rounded-lg text-white ${a.color}`}>
              <Icon name={a.icon} />
            </span>
            <span className="min-w-0">
              <span className="block truncate font-semibold">{a.title}</span>
              <span className="block truncate text-xs text-zinc-500">{a.sub}</span>
            </span>
          </Link>
        ))}
      </div>

      {/* Sayaçlar */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon="groups" tint="text-sky-500 bg-sky-500/10" label="Sınıflarım" value={groups.length} href="/siniflar" />
        <Stat icon="users" tint="text-emerald-500 bg-emerald-500/10" label="Öğrencilerim" value={studentCount} />
        <Stat icon="calendar" tint="text-violet-500 bg-violet-500/10" label="Bu hafta ders" value={weekLessons.length} href="/ders-programi" />
        <Stat icon="check" tint="text-amber-500 bg-amber-500/10" label="Not bekleyen teslim" value={pendingCount} href="/odevler" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Bu haftaki dersler">
          <WeekBars days={perDay} />
        </Panel>
        <Panel title="Sınıflara göre öğrenci">
          {groups.length === 0 ? (
            <Empty>Henüz sınıfın yok.</Empty>
          ) : (
            <ClassBars rows={groups.map((g) => ({ name: g.name, count: g.members.length, href: `/siniflar/${g.id}` }))} />
          )}
        </Panel>

        <Panel title="Bugünkü dersler" more={["/ders-programi", "Program →"]}>
          {todayLessons.length === 0 ? (
            <Empty>Bugün ders yok.</Empty>
          ) : (
            <ul className="flex flex-col gap-2">
              {todayLessons.map((l) => {
                const taken = l._count.attendance > 0;
                return (
                  <li key={l.id}>
                    <Link href={`/dersler/${l.id}`} className="flex items-center gap-3 rounded-lg border border-zinc-200 p-3 transition hover:border-zinc-400 dark:border-zinc-800 dark:hover:border-zinc-600">
                      <span className="w-12 shrink-0 font-semibold tabular-nums">{formatTime(l.startsAt, tz)}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{l.group.name}</span>
                        <span className="block truncate text-xs text-zinc-500">{l.topic ?? `${l.durationMin} dk`}</span>
                      </span>
                      <span className={`shrink-0 rounded-md px-2 py-1 text-xs font-medium ${taken ? "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300" : "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300"}`}>
                        {taken ? "Yoklama alındı" : "Yoklama al"}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>

        <Panel title="Yaklaşan ödevler (7 gün)" more={["/odevler", "Tümü →"]}>
          {upcoming.length === 0 ? (
            <Empty>Teslimi yaklaşan ödev yok.</Empty>
          ) : (
            <ul className="flex flex-col gap-2">
              {upcoming.map((a) => (
                <li key={a.id}>
                  <Link href={`/odevler/${a.id}`} className="flex items-center gap-3 rounded-lg border border-zinc-200 p-3 transition hover:border-zinc-400 dark:border-zinc-800 dark:hover:border-zinc-600">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{a.title}</span>
                      <span className="block truncate text-xs text-zinc-500">
                        {a.group?.name ?? "Tüm kulüp"} · {a.dueAt && formatDate(a.dueAt, tz)}
                      </span>
                    </span>
                    <span className="shrink-0 text-sm tabular-nums text-zinc-500">
                      {a._count.submissions}{a.group ? `/${a.group._count.members}` : ""} teslim
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}

// ── Parçalar ────────────────────────────────────

function Stat({ icon, tint, label, value, href }: { icon: IconName; tint: string; label: string; value: number; href?: string }) {
  const body = (
    <>
      <span className={`grid size-11 shrink-0 place-items-center rounded-lg ${tint}`}>
        <Icon name={icon} className="size-6" />
      </span>
      <span>
        <span className="block text-3xl font-semibold tabular-nums leading-none">{value}</span>
        <span className="mt-1 block text-xs font-medium uppercase tracking-wide text-zinc-500">{label}</span>
      </span>
    </>
  );
  const cls = "flex items-center gap-4 rounded-xl border border-zinc-200 p-4 dark:border-zinc-800";
  return href ? (
    <Link href={href} className={`${cls} transition hover:border-zinc-400 dark:hover:border-zinc-600`}>{body}</Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

function Panel({ title, more, children }: { title: string; more?: [string, string]; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-semibold">{title}</h2>
        {more && <Link href={more[0]} className="text-sm text-zinc-500 hover:underline">{more[1]}</Link>}
      </div>
      {children}
    </section>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="py-6 text-center text-sm text-zinc-500">{children}</p>;
}

// Günlük ders sayısı: dikey çubuklar (sayım verisi için çizgiden daha okunur). Bugün vurgulu.
function WeekBars({ days }: { days: { label: string; today: boolean; count: number }[] }) {
  const max = Math.max(1, ...days.map((d) => d.count));
  return (
    <div className="flex h-44 items-end gap-2" role="img" aria-label={days.map((d) => `${d.label} ${d.count} ders`).join(", ")}>
      {days.map((d) => (
        <div key={d.label} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
          <span className="text-xs tabular-nums text-zinc-500">{d.count || ""}</span>
          <div
            className={`w-full max-w-10 rounded-t-md ${d.today ? "bg-sky-500" : "bg-sky-500/35"}`}
            style={{ height: `${(d.count / max) * 80}%`, minHeight: 3 }}
          />
          <span className={`text-xs ${d.today ? "font-semibold" : "text-zinc-500"}`}>{d.label}</span>
        </div>
      ))}
    </div>
  );
}

// Sınıf başına öğrenci: yatay çubuklar, sayı çubuğun yanında
function ClassBars({ rows }: { rows: { name: string; count: number; href: string }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <ul className="flex flex-col gap-2.5">
      {rows.map((r) => (
        <li key={r.href}>
          <Link href={r.href} className="group block">
            <span className="flex justify-between text-sm">
              <span className="truncate group-hover:underline">{r.name}</span>
              <span className="tabular-nums text-zinc-500">{r.count}</span>
            </span>
            <span className="mt-1 block h-2 rounded-full bg-zinc-100 dark:bg-zinc-800">
              <span className="block h-full rounded-full bg-emerald-500" style={{ width: `${(r.count / max) * 100}%` }} />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

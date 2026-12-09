// 16.2 Yönetici ana sayfası: antrenör paneliyle aynı düzen, ama tüm kulübü gösterir:
// sayaçlar, haftalık ders grafiği, sınıflar, eğitmenler, bugünkü dersler (yoklama durumu), aidat özeti.

import Link from "next/link";
import { getClubDb, getViewer } from "@/lib/auth";
import { Role, parseClubSettings } from "@/lib/constants";
import { prisma } from "@/lib/tenant-db";
import { addDays, formatTime, mondayOf, toDateKey, zonedToUtc } from "@/lib/time";
import { Badge, DAY_SHORT, Empty, HBars, Panel, QuickActions, RowLink, Stat, WeekBars, type QuickAction } from "./dashboard-ui";

const ACTIONS: QuickAction[] = [
  { href: "/uyeler", title: "Üyeler", sub: "Ekle, düzenle", icon: "users", color: "bg-sky-500" },
  { href: "/uyeler/toplu", title: "Toplu Ekle", sub: "Listeden öğrenci", icon: "child", color: "bg-emerald-500" },
  { href: "/siniflar", title: "Sınıflar", sub: "Sınıf ve eğitmen", icon: "groups", color: "bg-teal-500" },
  { href: "/ders-programi", title: "Program", sub: "Haftalık dersler", icon: "calendar", color: "bg-violet-500" },
  { href: "/yoklama/rapor", title: "Yoklama Raporu", sub: "Devam durumu", icon: "chart", color: "bg-indigo-500" },
  { href: "/duyurular", title: "Duyuru", sub: "Kulübe haber ver", icon: "megaphone", color: "bg-amber-500" },
  { href: "/turnuvalar", title: "Turnuva", sub: "Kulüp turnuvası", icon: "trophy", color: "bg-rose-500" },
  { href: "/ayarlar", title: "Ayarlar", sub: "Kulüp bilgileri", icon: "settings", color: "bg-zinc-500" },
];

const tl = (n: number) => new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 0 }).format(n);

export async function AdminDashboard() {
  const v = await getViewer([Role.ADMIN]);
  const db = await getClubDb();
  const tz = v.tz;
  const today = toDateKey(new Date(), tz);
  const monday = mondayOf(today);
  const weekStart = zonedToUtc(monday, "00:00", tz);
  const weekEnd = zonedToUtc(addDays(monday, 7), "00:00", tz);
  const period = today.slice(0, 7); // bu ayın aidat dönemi "YYYY-MM"

  const [byRole, coaches, groups, weekLessons, club] = await Promise.all([
    db.clubMember.groupBy({ by: ["role"], where: { isActive: true }, _count: true }),
    db.clubMember.findMany({
      where: { role: Role.COACH, isActive: true },
      select: { user: { select: { id: true, name: true } } },
      orderBy: { user: { name: "asc" } },
    }),
    // Kural 1: GroupMember'a sınıf üzerinden eriş (sınıf zaten bu kulübe kilitli)
    db.group.findMany({
      select: { id: true, name: true, coachId: true, coach: { select: { name: true } }, _count: { select: { members: true } } },
      orderBy: { name: "asc" },
    }),
    db.lesson.findMany({
      where: { startsAt: { gte: weekStart, lt: weekEnd } },
      select: {
        id: true, startsAt: true, durationMin: true, topic: true,
        group: { select: { name: true, coachId: true, coach: { select: { name: true } } } },
        _count: { select: { attendance: true } },
      },
      orderBy: { startsAt: "asc" },
    }),
    // Club tablosu kulübün kendi kaydı: aidat açık mı, aylık tutar
    prisma.club.findUnique({ where: { id: v.clubId }, select: { settings: true, monthlyFee: true } }),
  ]);

  const count = (r: Role) => byRole.find((x) => x.role === r)?._count ?? 0;
  const perDay = DAY_SHORT.map((label, i) => ({
    label,
    today: addDays(monday, i) === today,
    count: weekLessons.filter((l) => toDateKey(l.startsAt, tz) === addDays(monday, i)).length,
  }));
  const todayLessons = weekLessons.filter((l) => toDateKey(l.startsAt, tz) === today);
  const missingToday = todayLessons.filter((l) => l._count.attendance === 0 && l.startsAt < new Date()).length;

  // Eğitmen başına: sınıf, öğrenci (sınıf üyeliği toplamı), bu hafta ders
  const coachRows = coaches.map(({ user }) => {
    const mine = groups.filter((g) => g.coachId === user.id);
    return {
      id: user.id,
      name: user.name,
      groups: mine.length,
      students: mine.reduce((s, g) => s + g._count.members, 0),
      lessons: weekLessons.filter((l) => l.group.coachId === user.id).length,
    };
  });
  const noCoach = groups.filter((g) => !g.coachId).length;

  const paymentsOn = parseClubSettings(club?.settings).payments === true;

  return (
    <div className="flex flex-col gap-6">
      <QuickActions actions={paymentsOn ? [...ACTIONS.slice(0, 7), { href: "/aidat", title: "Aidat", sub: "Ödeme takibi", icon: "wallet", color: "bg-lime-600" }] : ACTIONS} />

      {/* Sayaçlar */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon="users" tint="text-emerald-500 bg-emerald-500/10" label="Öğrenci" value={count(Role.STUDENT)} href="/uyeler" />
        <Stat icon="shield" tint="text-sky-500 bg-sky-500/10" label="Eğitmen" value={count(Role.COACH)} href="/uyeler" />
        <Stat icon="groups" tint="text-teal-500 bg-teal-500/10" label="Sınıf" value={groups.length} href="/siniflar" />
        <Stat icon="calendar" tint="text-violet-500 bg-violet-500/10" label="Bu hafta ders" value={weekLessons.length} href="/ders-programi" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Bu haftaki dersler (tüm kulüp)">
          <WeekBars days={perDay} />
        </Panel>

        <Panel title="Sınıflara göre öğrenci" more={["/siniflar", "Tümü →"]}>
          {groups.length === 0 ? (
            <Empty>Henüz sınıf yok.</Empty>
          ) : (
            <HBars rows={groups.map((g) => ({ name: g.name, sub: g.coach?.name ?? "eğitmen yok", count: g._count.members, href: `/siniflar/${g.id}` }))} />
          )}
        </Panel>

        <Panel title="Bugünkü dersler" more={["/ders-programi", "Program →"]}>
          {todayLessons.length === 0 ? (
            <Empty>Bugün ders yok.</Empty>
          ) : (
            <>
              {missingToday > 0 && (
                <p className="mb-2 text-sm text-amber-700 dark:text-amber-400">
                  Başlamış {missingToday} derste yoklama henüz alınmadı.
                </p>
              )}
              <ul className="flex flex-col gap-2">
                {todayLessons.map((l) => {
                  const taken = l._count.attendance > 0;
                  return (
                    <li key={l.id}>
                      <RowLink href={`/dersler/${l.id}`}>
                        <span className="w-12 shrink-0 font-semibold tabular-nums">{formatTime(l.startsAt, tz)}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium">{l.group.name}</span>
                          <span className="block truncate text-xs text-zinc-500">
                            {l.group.coach?.name ?? "Eğitmen yok"} · {l.topic ?? `${l.durationMin} dk`}
                          </span>
                        </span>
                        <Badge ok={taken}>{taken ? "Yoklama alındı" : "Yoklama yok"}</Badge>
                      </RowLink>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </Panel>

        <Panel title="Eğitmenler" more={["/uyeler", "Üyeler →"]}>
          {coachRows.length === 0 ? (
            <Empty>Henüz eğitmen yok.</Empty>
          ) : (
            <>
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs uppercase tracking-wide text-zinc-500">
                    <th className="pb-2 font-medium">Eğitmen</th>
                    <th className="pb-2 text-right font-medium">Sınıf</th>
                    <th className="pb-2 text-right font-medium">Öğrenci</th>
                    <th className="pb-2 text-right font-medium">Bu hafta</th>
                  </tr>
                </thead>
                <tbody className="tabular-nums">
                  {coachRows.map((c) => (
                    <tr key={c.id} className="border-t border-zinc-100 dark:border-zinc-800">
                      <td className="py-2">{c.name}</td>
                      <td className="py-2 text-right">{c.groups}</td>
                      <td className="py-2 text-right">{c.students}</td>
                      <td className="py-2 text-right">{c.lessons} ders</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {noCoach > 0 && (
                <p className="mt-2 text-sm text-amber-700 dark:text-amber-400">
                  {noCoach} sınıfın eğitmeni yok. <Link href="/siniflar" className="underline">Sınıflar</Link>
                </p>
              )}
            </>
          )}
        </Panel>

        {paymentsOn && <FeeSummary period={period} monthlyFee={club?.monthlyFee ? Number(club.monthlyFee) : null} />}
      </div>
    </div>
  );
}

// Bu ayın aidat özeti: tahsil edilen / beklenen, ödeyen sayısı, toplam borçlu
async function FeeSummary({ period, monthlyFee }: { period: string; monthlyFee: number | null }) {
  const db = await getClubDb();
  const [rows, debtorList] = await Promise.all([
    db.payment.findMany({ where: { period }, select: { amount: true, paidAt: true } }),
    db.payment.groupBy({ by: ["studentId"], where: { paidAt: null } }),
  ]);
  const total = rows.reduce((s, r) => s + Number(r.amount), 0);
  const paidRows = rows.filter((r) => r.paidAt);
  const collected = paidRows.reduce((s, r) => s + Number(r.amount), 0);
  const pct = total > 0 ? Math.round((collected / total) * 100) : 0;
  const [y, m] = period.split("-").map(Number);
  const monthName = new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("tr-TR", { month: "long", year: "numeric", timeZone: "UTC" });

  return (
    <Panel title={`Aidat · ${monthName}`} more={["/aidat", "Aidat →"]}>
      {rows.length === 0 ? (
        <Empty>
          Bu ayın aidat dönemi henüz oluşturulmadı.
          {!monthlyFee && " Önce ayarlardan aylık tutarı gir."}{" "}
          <Link href="/aidat" className="underline">Aidat sayfası</Link>
        </Empty>
      ) : (
        <div className="flex flex-col gap-3">
          <div className="flex items-end justify-between">
            <span className="text-3xl font-semibold tabular-nums leading-none">{tl(collected)}</span>
            <span className="text-sm text-zinc-500 tabular-nums">/ {tl(total)}</span>
          </div>
          <div className="h-2 rounded-full bg-zinc-100 dark:bg-zinc-800" role="img" aria-label={`Tahsilat %${pct}`}>
            <div className="h-full rounded-full bg-lime-600" style={{ width: `${pct}%` }} />
          </div>
          <p className="text-sm text-zinc-500 tabular-nums">
            {paidRows.length}/{rows.length} öğrenci ödedi · %{pct}
          </p>
          {debtorList.length > 0 && (
            <p className="text-sm text-amber-700 dark:text-amber-400">
              Toplam {debtorList.length} öğrencinin ödenmemiş aidatı var (tüm aylar).
            </p>
          )}
        </div>
      )}
    </Panel>
  );
}

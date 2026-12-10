// 17.1 Öğrenci ana sayfası (antrenör/yönetici paneliyle aynı düzen): hızlı kartlar, sayaçlar,
// bekleyen ödevler ve sıradaki dersler. Sadece öğrencinin kendi verisi gösterilir (KVKK).

import { getClubDb, getViewer } from "@/lib/auth";
import { assignmentWhere } from "@/lib/assignments";
import { Role } from "@/lib/constants";
import { currentPeriod, monthlyStarCounts } from "@/lib/stars";
import { formatDate, formatTime } from "@/lib/time";
import { Badge, Empty, Panel, QuickActions, RowLink, Stat, type QuickAction } from "./dashboard-ui";

const ACTIONS: QuickAction[] = [
  { href: "/bulmacalar", title: "Bulmaca Çöz", sub: "Taktik antrenmanı", icon: "puzzle", color: "bg-amber-500" },
  { href: "/ogren", title: "Öğren", sub: "Öğrenme yolu", icon: "learn", color: "bg-indigo-500" },
  { href: "/acilislar", title: "Açılışlar", sub: "Açılış antrenmanı", icon: "branch", color: "bg-teal-500" },
  { href: "/oyna", title: "Canlı Oyun", sub: "Arkadaşınla oyna", icon: "game", color: "bg-orange-500" },
];

export async function StudentDashboard() {
  const v = await getViewer([Role.STUDENT]);
  const db = await getClubDb();
  const now = new Date();

  const [member, solved, stars, pending, lessons] = await Promise.all([
    db.clubMember.findFirst({ where: { userId: v.userId }, select: { rating: true } }),
    db.puzzleAttempt.findMany({ where: { userId: v.userId, solved: true }, select: { puzzleId: true }, distinct: ["puzzleId"] }),
    monthlyStarCounts(v.clubId, currentPeriod(v.tz), v.tz, [v.userId]),
    // Teslim etmediğim, süresi geçmemiş ödevler
    db.assignment.findMany({
      where: {
        AND: [
          await assignmentWhere(v),
          { submissions: { none: { studentId: v.userId } } },
          { OR: [{ dueAt: null }, { dueAt: { gte: now } }] },
        ],
      },
      select: { id: true, title: true, dueAt: true },
      orderBy: { dueAt: "asc" },
      take: 5,
    }),
    // Kural 1: dersler sınıf üzerinden (öğrencinin üye olduğu sınıflar)
    db.lesson.findMany({
      where: { startsAt: { gte: new Date(now.getTime() - 2 * 3_600_000) }, group: { members: { some: { userId: v.userId } } } },
      select: { id: true, startsAt: true, durationMin: true, topic: true, group: { select: { name: true } } },
      orderBy: { startsAt: "asc" },
      take: 4,
    }),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <QuickActions actions={ACTIONS} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon="chart" tint="text-sky-500 bg-sky-500/10" label="Kulüp puanım" value={member?.rating ?? "—"} href="/ilerleme" />
        <Stat icon="award" tint="text-amber-500 bg-amber-500/10" label="Bu ay yıldız" value={stars.get(v.userId) ?? 0} href="/yildizlar" />
        <Stat icon="puzzle" tint="text-violet-500 bg-violet-500/10" label="Çözülen bulmaca" value={solved.length} href="/bulmacalar/istatistik" />
        <Stat icon="check" tint="text-emerald-500 bg-emerald-500/10" label="Bekleyen ödev" value={pending.length} href="/odevler" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Ödevlerim" more={["/odevler", "Tümü →"]}>
          {pending.length === 0 ? (
            <Empty>Bekleyen ödevin yok 🎉</Empty>
          ) : (
            <ul className="flex flex-col gap-2">
              {pending.map((a) => {
                const soon = !!a.dueAt && a.dueAt.getTime() - now.getTime() < 2 * 86_400_000;
                return (
                  <li key={a.id}>
                    <RowLink href={`/odevler/${a.id}`}>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{a.title}</span>
                        <span className="block text-xs text-zinc-500">{a.dueAt ? `Son: ${formatDate(a.dueAt, v.tz, false)} ${formatTime(a.dueAt, v.tz)}` : "Son tarih yok"}</span>
                      </span>
                      <Badge ok={!soon}>{soon ? "Yaklaşıyor" : "Yap"}</Badge>
                    </RowLink>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>

        <Panel title="Sıradaki derslerim" more={["/ders-programi", "Program →"]}>
          {lessons.length === 0 ? (
            <Empty>Planlanmış ders yok.</Empty>
          ) : (
            <ul className="flex flex-col gap-2">
              {lessons.map((l) => (
                <li key={l.id} className="flex items-center gap-3 rounded-lg border border-zinc-200 p-3 dark:border-zinc-800">
                  {/* Takvim yaprağı: gün + kısa ay */}
                  <span className="grid w-14 shrink-0 place-items-center rounded-lg bg-brand/10 py-1.5 text-brand">
                    <span className="text-lg font-bold leading-none">{l.startsAt.toLocaleDateString("tr-TR", { day: "numeric", timeZone: v.tz })}</span>
                    <span className="mt-0.5 text-[11px] font-medium uppercase">{l.startsAt.toLocaleDateString("tr-TR", { month: "short", timeZone: v.tz })}</span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{l.group.name}</span>
                    <span className="block truncate text-xs text-zinc-500">
                      {l.startsAt.toLocaleDateString("tr-TR", { weekday: "long", timeZone: v.tz })} {formatTime(l.startsAt, v.tz)} · {l.topic ?? `${l.durationMin} dk`}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}

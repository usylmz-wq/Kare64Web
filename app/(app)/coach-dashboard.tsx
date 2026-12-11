// 16.1 Antrenör ana sayfası: hızlı işlem kartları, sayaçlar, haftalık ders grafiği,
// sınıflara göre öğrenci, bugünkü dersler ve yaklaşan ödevler.
// Sunucu bileşeni: veriyi kendisi çeker; görsel parçalar dashboard-ui.tsx'te (yönetici paneliyle ortak).

import { getClubDb, getViewer } from "@/lib/auth";
import { AssignmentType, GameStatus, Role, SimulStatus } from "@/lib/constants";
import { classCompletion } from "@/lib/assignment-tracking";
import { simulScore } from "@/lib/simuls";
import { addDays, formatDate, formatTime, mondayOf, toDateKey, zonedToUtc } from "@/lib/time";
import { Badge, DAY_SHORT, Empty, HBars, Panel, QuickActions, RowLink, Stat, WeekBars, type QuickAction } from "./dashboard-ui";

const ACTIONS: QuickAction[] = [
  { href: "/bulmacalar", title: "Bulmaca Çöz", sub: "Sınıfla tahtada", icon: "puzzle", color: "bg-amber-500" },
  { href: "/odevler", title: "Ödevler", sub: "Ver ve takip et", icon: "check", color: "bg-emerald-500" },
  { href: "/yoklama", title: "Yoklama", sub: "Derse kim geldi", icon: "users", color: "bg-sky-500" },
  { href: "/ders-programi", title: "Program", sub: "Haftalık dersler", icon: "calendar", color: "bg-teal-500" },
  { href: "/turnuvalar", title: "Turnuva", sub: "Sınıf turnuvası aç", icon: "trophy", color: "bg-rose-500" },
  { href: "/ogren/ilerleme", title: "Öğrenme Yolu", sub: "Kim nerede kaldı", icon: "learn", color: "bg-indigo-500" },
  { href: "/yildizlar", title: "Yıldız Ver", sub: "Öğrenciyi ödüllendir", icon: "award", color: "bg-violet-500" },
  { href: "/oyna", title: "Canlı Oyun", sub: "Öğrencilerle oyna", icon: "game", color: "bg-orange-500" },
];

const RESULT: Record<string, string> = { WHITE_WIN: "1-0", BLACK_WIN: "0-1", DRAW: "½-½" };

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

  // 20.4 Öğrencilerin oyunları: eğitmenin sınıflarındaki öğrencilerin bitmiş oyunları
  const studentIds = [...new Set(groups.flatMap((g) => g.members.map((m) => m.userId)))];
  const studentGames = { status: GameStatus.FINISHED, OR: [{ whiteId: { in: studentIds } }, { blackId: { in: studentIds } }] };

  const [weekLessons, pendingCount, upcoming, completion, simuls, weekGames, recentGames] = await Promise.all([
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
    classCompletion(v.clubId, groupIds), // 18.4
    db.simul.findMany({
      where: { hostId: v.userId, status: SimulStatus.ACTIVE },
      select: { id: true, name: true, hostColor: true, games: { select: { status: true, result: true } } },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    db.game.count({ where: { ...studentGames, endedAt: { gte: weekStart, lt: weekEnd } } }),
    db.game.findMany({
      where: studentGames,
      select: { id: true, result: true, endedAt: true, white: { select: { name: true } }, black: { select: { name: true } } },
      orderBy: { endedAt: "desc" },
      take: 5,
    }),
  ]);

  const studentCount = studentIds.length;
  const perDay = DAY_SHORT.map((label, i) => ({
    label,
    today: addDays(monday, i) === today,
    count: weekLessons.filter((l) => toDateKey(l.startsAt, tz) === addDays(monday, i)).length,
  }));
  const todayLessons = weekLessons.filter((l) => toDateKey(l.startsAt, tz) === today);

  return (
    <div className="flex flex-col gap-6">
      <QuickActions actions={ACTIONS} />

      {/* Sayaçlar */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <Stat icon="groups" tint="text-sky-500 bg-sky-500/10" label="Sınıflarım" value={groups.length} href="/siniflar" />
        <Stat icon="users" tint="text-emerald-500 bg-emerald-500/10" label="Öğrencilerim" value={studentCount} />
        <Stat icon="calendar" tint="text-violet-500 bg-violet-500/10" label="Bu hafta ders" value={weekLessons.length} href="/ders-programi" />
        <Stat icon="check" tint="text-amber-500 bg-amber-500/10" label="Not bekleyen teslim" value={pendingCount} href="/odevler" />
        <Stat icon="game" tint="text-orange-500 bg-orange-500/10" label="Bu hafta öğrenci oyunu" value={weekGames} href="/oyunlar?ogrencilerim=1" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Bu haftaki dersler">
          <WeekBars days={perDay} />
        </Panel>
        <Panel title="Sınıflara göre öğrenci">
          {groups.length === 0 ? (
            <Empty>Henüz sınıfın yok.</Empty>
          ) : (
            <HBars rows={groups.map((g) => ({ name: g.name, count: g.members.length, href: `/siniflar/${g.id}` }))} />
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
                    <RowLink href={`/dersler/${l.id}`}>
                      <span className="w-12 shrink-0 font-semibold tabular-nums">{formatTime(l.startsAt, tz)}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{l.group.name}</span>
                        <span className="block truncate text-xs text-zinc-500">{l.topic ?? `${l.durationMin} dk`}</span>
                      </span>
                      <Badge ok={taken}>{taken ? "Yoklama alındı" : "Yoklama al"}</Badge>
                    </RowLink>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>

        <Panel title="Ödev takibi" more={["/odevler/takip", "Tablo →"]}>
          {completion.every((c) => c.pct === null) ? (
            <Empty>Sınıflarına verilmiş ödev yok.</Empty>
          ) : (
            <HBars
              max={100}
              unit="%"
              color="bg-emerald-500"
              rows={completion
                .filter((c) => c.pct !== null)
                .map((c) => ({ name: groups.find((g) => g.id === c.groupId)!.name, sub: `son ${c.assignments} ödev`, count: c.pct!, href: `/odevler/takip?sinif=${c.groupId}` }))}
            />
          )}
        </Panel>

        <Panel title="Simultane" more={["/simultane", simuls.length ? "Tümü →" : "Yeni →"]}>
          {simuls.length === 0 ? (
            <Empty>Süren simultane yok. Birden çok öğrenciyle aynı anda oynamak için yeni bir tane aç.</Empty>
          ) : (
            <ul className="flex flex-col gap-2">
              {simuls.map((s) => {
                const sc = simulScore(s);
                return (
                  <li key={s.id}>
                    <RowLink href={`/simultane/${s.id}`}>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{s.name}</span>
                        <span className="block truncate text-xs text-zinc-500">{sc.active} / {s.games.length} tahta sürüyor</span>
                      </span>
                      <span className="shrink-0 text-sm tabular-nums text-zinc-500">{sc.win}G {sc.draw}B {sc.loss}M</span>
                    </RowLink>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>

        <Panel title="Öğrenci oyunları" more={["/oyunlar?ogrencilerim=1", "Tümü →"]}>
          {recentGames.length === 0 ? (
            <Empty>Öğrencilerinin bitmiş oyunu yok.</Empty>
          ) : (
            <ul className="flex flex-col gap-2">
              {recentGames.map((g) => (
                <li key={g.id}>
                  <RowLink href={`/analiz?oyun=${g.id}`}>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">♔ {g.white.name} – ♚ {g.black.name}</span>
                      <span className="block truncate text-xs text-zinc-500">{g.endedAt && formatDate(g.endedAt, tz)}</span>
                    </span>
                    <span className="shrink-0 font-mono text-sm font-semibold">{RESULT[g.result ?? ""] ?? "?"}</span>
                    <span className="shrink-0 text-xs text-zinc-500">🔍 Analiz</span>
                  </RowLink>
                </li>
              ))}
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
                  <RowLink href={`/odevler/${a.id}`}>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{a.title}</span>
                      <span className="block truncate text-xs text-zinc-500">
                        {a.group?.name ?? "Tüm kulüp"} · {a.dueAt && formatDate(a.dueAt, tz)}
                      </span>
                    </span>
                    <span className="shrink-0 text-sm tabular-nums text-zinc-500">
                      {a._count.submissions}{a.group ? `/${a.group._count.members}` : ""} teslim
                    </span>
                  </RowLink>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}

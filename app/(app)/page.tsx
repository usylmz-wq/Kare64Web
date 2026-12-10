import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { getActiveClub, getClubDb, getCurrentUser, getViewer } from "@/lib/auth";
import { contentWhere } from "@/lib/content";
import { dailyPuzzle, dailySolvers } from "@/lib/puzzles";
import { latestHonor, periodLabel } from "@/lib/stars";
import { toDateKey, zonedToUtc } from "@/lib/time";
import { prisma } from "@/lib/tenant-db";
import { Role, RoleLabel } from "@/lib/constants";
import { AdminDashboard } from "./admin-dashboard";
import { CoachDashboard } from "./coach-dashboard";
import { StudentDashboard } from "./student-dashboard";

// Panel (dashboard): role göre farklı içerik. Kartlar şimdilik basit; ilgili fazlarda dolacak.
export default function DashboardPage() {
  return (
    <Suspense fallback={<p className="text-zinc-500">Yükleniyor…</p>}>
      <Dashboard />
    </Suspense>
  );
}

async function Dashboard() {
  const [user, club] = await Promise.all([getCurrentUser(), getActiveClub()]);

  return (
    <div className="mx-auto max-w-6xl">
      {/* 17.1 Karşılama bandı: kulüp renginde geçiş + tahta deseni */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-brand to-brand/70 p-6 text-white shadow-md md:p-8">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-6 -top-6 size-48 rotate-12 opacity-15"
          style={{ backgroundImage: "repeating-conic-gradient(#fff 0 25%, transparent 0 50%)", backgroundSize: "48px 48px" }}
        />
        <p className="text-sm font-medium text-white/80">{new Date().toLocaleDateString("tr-TR", { weekday: "long", day: "numeric", month: "long", timeZone: club?.timezone })}</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight">Hoş geldin, {user.name.split(" ")[0]} 👋</h1>
        <p className="mt-1 text-white/85">
          {club ? `${club.name} · ${RoleLabel[club.role]}` : "Platform yöneticisi"}
        </p>
      </section>

      <div className="mt-6">
        {club?.role === Role.ADMIN && <AdminDashboard />}
        {club?.role === Role.COACH && <CoachDashboard />}
        {club?.role === Role.STUDENT && <StudentDashboard />}
        {club?.role === Role.PARENT && <ParentPanel userId={user.id} />}
        {!club && user.isSuperAdmin && <SuperAdminPanel />}
      </div>
      {club && <HonorCard />}
      {club && <DailyPuzzleCard />}
      {club && <LatestAnnouncements />}
    </div>
  );
}

// ── Roller ──────────────────────────────────────

async function ParentPanel({ userId }: { userId: string }) {
  const db = await getClubDb();
  // Sadece BU kulüpteki, bu veliye bağlı öğrenciler
  const children = await db.clubMember.findMany({
    where: { role: Role.STUDENT, user: { parentLinks: { some: { parentId: userId } } } },
    select: { user: { select: { name: true } } },
  });

  return (
    <Grid>
      <Card title="Çocuğum">
        <List items={children.map((c) => c.user.name)} empty="Bu kulüpte bağlı öğrenci yok." />
      </Card>
      <Card title="Yoklama, ödev ve sonuçlar">
        <Link href="/cocugum" className="text-sm font-medium text-brand underline underline-offset-4">Çocuğumun sayfasına git →</Link>
      </Card>
    </Grid>
  );
}

async function SuperAdminPanel() {
  // Club tablosu kulüp verisi değil, kulüplerin listesi → süper admin hepsini görebilir
  const [clubCount, activeClubCount] = await Promise.all([
    prisma.club.count(),
    prisma.club.count({ where: { isActive: true } }),
  ]);
  return (
    <Grid>
      <StatCard label="Toplam kulüp" value={clubCount} />
      <StatCard label="Aktif kulüp" value={activeClubCount} />
      <Card title="Hızlı erişim">
        <Link href="/platform" className="text-sm font-medium underline underline-offset-4">
          Platform yönetimine git →
        </Link>
      </Card>
    </Grid>
  );
}

// 16.3: ayın öğrencisi (yönetici seçtiyse; bu ay ya da geçen ay)
async function HonorCard() {
  const v = await getViewer();
  const h = await latestHonor(v.clubId, v.tz);
  if (!h) return null;
  return (
    <Link href={`/yildizlar?ay=${h.period}`} className="mt-6 flex items-center gap-4 rounded-xl border border-amber-300 bg-amber-50 p-4 transition hover:border-amber-500 dark:border-amber-800 dark:bg-amber-950/40">
      <span className="text-3xl" aria-hidden>🏅</span>
      <span>
        <span className="block text-xs font-medium uppercase tracking-wide text-amber-700 dark:text-amber-400">Ayın öğrencisi · {periodLabel(h.period)}</span>
        <span className="block text-lg font-semibold">{h.student.name}</span>
        {h.note && <span className="block text-sm text-zinc-600 dark:text-zinc-400">{h.note}</span>}
      </span>
    </Link>
  );
}

// 12.1: günün bulmacası kartı
async function DailyPuzzleCard() {
  const v = await getViewer();
  const dateKey = toDateKey(new Date(), v.tz);
  const dayStart = zonedToUtc(dateKey, "00:00", v.tz);
  const p = await dailyPuzzle(v.clubId, dateKey, dayStart);
  if (!p) return null;
  const solvers = await dailySolvers(v.clubId, p.id, dayStart);
  const solved = solvers.some((s) => s.userId === v.userId);
  return (
    <Link href="/bulmacalar/gunun" className="mt-6 flex items-center justify-between gap-4 rounded-xl border border-zinc-200 bg-white shadow-sm dark:bg-zinc-900 p-4 transition hover:border-zinc-900 dark:border-zinc-800 dark:hover:border-zinc-300">
      <span>
        <span className="block font-semibold">🧩 Günün bulmacası</span>
        <span className="text-sm text-zinc-500">Zorluk {p.rating} · bugün {solvers.length} kişi çözdü</span>
      </span>
      <span className={`shrink-0 rounded-lg px-3 py-1.5 text-sm font-medium ${solved ? "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300" : "bg-brand text-white"}`}>
        {solved ? "Çözdün ✓" : "Çöz →"}
      </span>
    </Link>
  );
}

// 5.1: panelde son duyurular (sabitler önce)
async function LatestAnnouncements() {
  const v = await getViewer();
  const db = await getClubDb();
  const items = await db.announcement.findMany({
    where: await contentWhere(v),
    select: { id: true, title: true, body: true, pinned: true, group: { select: { name: true } } },
    orderBy: [{ pinned: "desc" }, { createdAt: "desc" }],
    take: 3,
  });
  return (
    <section className="mt-6">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="font-semibold">Son duyurular</h2>
        <Link href="/duyurular" className="text-sm text-zinc-500 hover:underline">Tümü →</Link>
      </div>
      {items.length === 0 ? (
        <p className="text-sm text-zinc-500">Duyuru yok.</p>
      ) : (
        <div className="grid gap-3 md:grid-cols-3">
          {items.map((a) => (
            <Link key={a.id} href="/duyurular" className={`rounded-xl border p-4 transition hover:border-zinc-900 dark:hover:border-zinc-300 ${a.pinned ? "border-amber-300 dark:border-amber-800" : "border-zinc-200 dark:border-zinc-800"}`}>
              <p className="text-xs text-zinc-500">{a.pinned ? "📌 " : ""}{a.group?.name ?? "Tüm kulüp"}</p>
              <p className="mt-1 font-medium">{a.title}</p>
              <p className="mt-1 line-clamp-2 text-sm text-zinc-600 dark:text-zinc-400">{a.body}</p>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}

// ── Küçük UI parçaları ──────────────────────────

function Grid({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{children}</div>;
}

function StatCard({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white shadow-sm dark:bg-zinc-900 p-4 dark:border-zinc-800">
      <p className="text-sm text-zinc-500">{label}</p>
      <p className="mt-1 text-3xl font-semibold tabular-nums">{value}</p>
    </div>
  );
}

// Geniş kart: mobilde ve masaüstünde 2 sütun kaplar
function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="col-span-2 rounded-xl border border-zinc-200 bg-white shadow-sm dark:bg-zinc-900 p-4 dark:border-zinc-800">
      <p className="mb-2 font-medium">{title}</p>
      {children}
    </div>
  );
}

function List({ items, empty }: { items: string[]; empty: string }) {
  if (items.length === 0) return <p className="text-sm text-zinc-500">{empty}</p>;
  return (
    <ul className="flex flex-col gap-1 text-sm">
      {items.map((t, i) => (
        <li key={i}>{t}</li>
      ))}
    </ul>
  );
}

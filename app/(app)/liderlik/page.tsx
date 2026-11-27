import type { Metadata } from "next";
import { Suspense } from "react";
import { getClubDb, getViewer } from "@/lib/auth";
import { Role, parseClubSettings } from "@/lib/constants";
import { prisma } from "@/lib/tenant-db";
import { daysAgo } from "@/lib/time";
import { Loading, PageTitle, Section } from "../ui";

export const metadata: Metadata = { title: "Liderlik tablosu — Kare64" };

// 10.4 Liderlik tablosu: kulüp puanı + son 30 günde çözülen bulmaca
export default function LeaderboardPage() {
  return (
    <div className="mx-auto max-w-4xl">
      <PageTitle title="Liderlik tablosu" sub="Sadece bu kulübün öğrencileri" />
      <Suspense fallback={<Loading />}>
        <Boards />
      </Suspense>
    </div>
  );
}

async function Boards() {
  const v = await getViewer();
  const club = await prisma.club.findUnique({ where: { id: v.clubId }, select: { settings: true } });
  if (parseClubSettings(club?.settings).badges === false) return <p className="text-sm text-zinc-500">Rozetler ve liderlik tablosu bu kulüpte kapalı.</p>;
  const db = await getClubDb();
  const [byRating, solved] = await Promise.all([
    db.clubMember.findMany({
      where: { role: Role.STUDENT, isActive: true },
      select: { rating: true, user: { select: { id: true, name: true } } },
      orderBy: { rating: "desc" },
      take: 20,
    }),
    db.puzzleAttempt.groupBy({
      by: ["userId"],
      where: { solved: true, createdAt: { gte: daysAgo(30) }, user: { clubMemberships: { some: { clubId: v.clubId, role: Role.STUDENT, isActive: true } } } },
      _count: true,
      orderBy: { _count: { userId: "desc" } },
      take: 20,
    }),
  ]);
  const names = new Map(
    (await prisma.user.findMany({ where: { id: { in: solved.map((s) => s.userId) } }, select: { id: true, name: true } })).map((u) => [u.id, u.name]),
  );
  return (
    <div className="grid gap-x-6 md:grid-cols-2">
      <Section title="Kulüp puanı" className="mt-0">
        <Board meId={v.userId} rows={byRating.map((m) => ({ id: m.user.id, name: m.user.name, value: m.rating }))} />
      </Section>
      <Section title="Bulmaca (son 30 gün)" className="mt-0">
        <Board meId={v.userId} rows={solved.map((s) => ({ id: s.userId, name: names.get(s.userId) ?? "?", value: s._count }))} />
      </Section>
    </div>
  );
}

// KVKK: sadece ad ve skor; çocukların başka bilgisi gösterilmez
function Board({ rows, meId }: { rows: { id: string; name: string; value: number }[]; meId: string }) {
  if (rows.length === 0) return <p className="text-sm text-zinc-500">Henüz veri yok.</p>;
  return (
    <ol className="flex flex-col gap-1 text-sm">
      {rows.map((r, i) => (
        <li key={r.id} className={`flex items-center justify-between rounded-lg px-2 py-1.5 ${r.id === meId ? "bg-zinc-100 font-medium dark:bg-zinc-800" : ""}`}>
          <span><span className="inline-block w-7 text-zinc-400">{i < 3 ? ["🥇", "🥈", "🥉"][i] : `${i + 1}.`}</span>{r.name}</span>
          <span className="tabular-nums">{r.value}</span>
        </li>
      ))}
    </ol>
  );
}

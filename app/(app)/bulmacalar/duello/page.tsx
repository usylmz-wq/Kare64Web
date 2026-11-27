import type { Metadata } from "next";
import { Suspense } from "react";
import { getClubDb, getViewer } from "@/lib/auth";
import { PuzzleRunMode } from "@/lib/constants";
import { formatDate } from "@/lib/time";
import { Loading, PageTitle, Section } from "../../ui";
import { DuelRoom } from "./duel-room";

export const metadata: Metadata = { title: "Bulmaca Düellosu — Kare64" };

// 12.3 Bulmaca Düellosu
export default function DuelPage() {
  return (
    <div className="mx-auto max-w-5xl">
      <PageTitle title="Bulmaca Düellosu" back={["/bulmacalar", "Bulmacalar"]} sub="Aynı bulmacalar, aynı süre: kim daha çok çözecek?" />
      <DuelRoom />
      <Suspense fallback={<Loading />}>
        <History />
      </Suspense>
    </div>
  );
}

async function History() {
  const v = await getViewer();
  const db = await getClubDb();
  const runs = await db.puzzleRun.findMany({
    where: { userId: v.userId, mode: PuzzleRunMode.DUEL, endedAt: { not: null } },
    select: { id: true, duelId: true, score: true, won: true, endedAt: true, opponent: { select: { name: true } } },
    orderBy: { endedAt: "desc" },
    take: 10,
  });
  if (runs.length === 0) return null;
  const opp = await db.puzzleRun.findMany({ where: { duelId: { in: runs.map((r) => r.duelId!) }, userId: { not: v.userId } }, select: { duelId: true, score: true } });
  const oppScore = new Map(opp.map((o) => [o.duelId, o.score]));
  const wins = runs.filter((r) => r.won === true).length;
  return (
    <Section title={`Son düellolar (${wins} galibiyet / ${runs.length})`}>
      <ul className="flex flex-col gap-1 text-sm">
        {runs.map((r) => (
          <li key={r.id} className="flex justify-between">
            <span>{r.won === true ? "🏆" : r.won === false ? "✗" : "🤝"} {r.opponent?.name ?? "?"}</span>
            <span className="tabular-nums text-zinc-500">{r.score} – {oppScore.get(r.duelId) ?? "?"} · {r.endedAt && formatDate(r.endedAt, v.tz, false)}</span>
          </li>
        ))}
      </ul>
    </Section>
  );
}

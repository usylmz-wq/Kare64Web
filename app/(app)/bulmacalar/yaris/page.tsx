import type { Metadata } from "next";
import { Suspense } from "react";
import { getClubDb, getViewer } from "@/lib/auth";
import { PuzzleRunMode } from "@/lib/constants";
import { rushLeaderboard } from "@/lib/rush";
import { daysAgo } from "@/lib/time";
import { Loading, PageTitle, Section } from "../../ui";
import { RushGame } from "./rush-game";

export const metadata: Metadata = { title: "Bulmaca Yarışı — Kare64" };

// 12.2 Bulmaca Yarışı: süreye karşı, kişisel rekor + kulüp sıralaması
export default function RushPage() {
  return (
    <div className="mx-auto max-w-5xl">
      <PageTitle title="Bulmaca Yarışı" back={["/bulmacalar", "Bulmacalar"]} />
      <Suspense fallback={<Loading />}>
        <Rush />
      </Suspense>
    </div>
  );
}

async function Rush() {
  const v = await getViewer();
  const db = await getClubDb();
  const [mine, week3, all3, all5] = await Promise.all([
    db.puzzleRun.groupBy({ by: ["mode"], where: { userId: v.userId, endedAt: { not: null }, mode: { not: PuzzleRunMode.DUEL } }, _max: { score: true } }),
    rushLeaderboard(v.clubId, PuzzleRunMode.RUSH3, daysAgo(7)),
    rushLeaderboard(v.clubId, PuzzleRunMode.RUSH3),
    rushLeaderboard(v.clubId, PuzzleRunMode.RUSH5),
  ]);
  const bests = Object.fromEntries(mine.map((m) => [m.mode, m._max.score ?? 0]));

  const Board = ({ title, rows }: { title: string; rows: { userId: string; name: string; score: number }[] }) => (
    <Section title={title} className="mt-0">
      {rows.length === 0 ? <p className="text-sm text-zinc-500">Henüz skor yok.</p> : (
        <ol className="flex flex-col gap-1 text-sm">
          {rows.map((r, i) => (
            <li key={r.userId} className={`flex justify-between ${r.userId === v.userId ? "font-semibold" : ""}`}>
              <span>{i < 3 ? ["🥇", "🥈", "🥉"][i] : `${i + 1}.`} {r.name}</span>
              <span className="tabular-nums">{r.score}</span>
            </li>
          ))}
        </ol>
      )}
    </Section>
  );

  return (
    <>
      <RushGame bests={bests} />
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {Board({ title: "Bu hafta · 3 dk", rows: week3 })}
        {Board({ title: "Tüm zamanlar · 3 dk", rows: all3 })}
        {Board({ title: "Tüm zamanlar · 5 dk", rows: all5 })}
      </div>
    </>
  );
}

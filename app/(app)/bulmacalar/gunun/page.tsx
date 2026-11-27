import type { Metadata } from "next";
import { Suspense } from "react";
import { getViewer } from "@/lib/auth";
import { dailyPuzzle, dailySolvers, themeLabel } from "@/lib/puzzles";
import { formatDate, formatTime, toDateKey, zonedToUtc } from "@/lib/time";
import { Loading, PageTitle, Section } from "../../ui";
import { PuzzleSolver } from "../puzzle-solver";

export const metadata: Metadata = { title: "Günün bulmacası — Kare64" };

// 12.1 Günün bulmacası: kulüpte herkese aynı bulmaca + bugün çözenler
export default function DailyPuzzlePage() {
  return (
    <div className="mx-auto max-w-5xl">
      <Suspense fallback={<Loading />}>
        <Daily />
      </Suspense>
    </div>
  );
}

async function Daily() {
  const v = await getViewer();
  const now = new Date();
  const dateKey = toDateKey(now, v.tz);
  const dayStart = zonedToUtc(dateKey, "00:00", v.tz);
  const p = await dailyPuzzle(v.clubId, dateKey, dayStart);
  if (!p) return <><PageTitle title="Günün bulmacası" back={["/bulmacalar", "Bulmacalar"]} /><p className="text-sm text-zinc-500">Henüz bulmaca havuzu boş.</p></>;
  const solvers = await dailySolvers(v.clubId, p.id, dayStart);
  const mine = solvers.find((s) => s.userId === v.userId);

  return (
    <>
      <PageTitle
        title="Günün bulmacası"
        back={["/bulmacalar", "Bulmacalar"]}
        sub={`${formatDate(now, v.tz)} · Zorluk ${p.rating}${p.themes.length ? " · " + p.themes.slice(0, 2).map((t) => themeLabel(t.theme)).join(", ") : ""}`}
      />
      {mine && (
        <p className="mb-4 rounded-lg bg-green-50 p-3 text-sm text-green-800 dark:bg-green-950/40 dark:text-green-300">
          Bugünün bulmacasını çözdün ✓ Yarın yenisi gelecek. İstersen tekrar çözebilirsin.
        </p>
      )}
      <PuzzleSolver key={p.id} puzzle={{ id: p.id, fen: p.fen, moves: p.moves, source: p.source }} nextHref="/bulmacalar/gunun" backHref="/bulmacalar/gunun" backLabel="Sonuçları gör" />
      <Section title={`Bugün çözenler (${solvers.length})`}>
        {solvers.length === 0 ? <p className="text-sm text-zinc-500">Henüz kimse çözmedi — ilk sen ol!</p> : (
          <ol className="flex flex-col gap-1 text-sm">
            {solvers.map((s, i) => (
              <li key={s.userId} className={`flex justify-between ${s.userId === v.userId ? "font-semibold" : ""}`}>
                <span>{i + 1}. {s.user.name}</span>
                <span className="tabular-nums text-zinc-500">{formatTime(s.createdAt, v.tz)}{s.timeMs ? ` · ${Math.round(s.timeMs / 1000)} sn` : ""}</span>
              </li>
            ))}
          </ol>
        )}
      </Section>
    </>
  );
}

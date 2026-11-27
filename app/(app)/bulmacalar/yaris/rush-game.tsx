"use client";
// 12.2 Bulmaca Yarışı ekranı: geri sayım, skor, hatalar (3 hakkın var), bitiş ekranı.

import { useEffect, useState } from "react";
import Link from "next/link";
import { QuickPuzzle } from "@/components/quick-puzzle";
import type { PublicPuzzle } from "@/lib/rush";
import { answerRushAction, startRushAction } from "./actions";

type Run = { runId: string; puzzle: PublicPuzzle; endsAtLocal: number; score: number; mistakes: number };
type End = { score: number; best: number; isRecord: boolean; reason: string };

export function RushGame({ bests }: { bests: Record<string, number> }) {
  const [run, setRun] = useState<Run | null>(null);
  const [end, setEnd] = useState<End | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(0);
  const [mode, setMode] = useState<"RUSH3" | "RUSH5">("RUSH3");

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(t);
  }, []);

  async function start() {
    setBusy(true);
    setError(null);
    setEnd(null);
    const r = await startRushAction(mode);
    setBusy(false);
    if (!r.ok) return setError(r.error);
    // Sunucu saatini yerel saate çevir (bilgisayar saati farklı olabilir)
    setRun({ runId: r.runId, puzzle: r.puzzle, endsAtLocal: Date.now() + (r.endsAt - r.serverNow), score: 0, mistakes: 0 });
  }

  async function answer(played: string[], timeUp = false) {
    if (!run) return;
    setBusy(true);
    const r = await answerRushAction(run.runId, run.puzzle.id, played, timeUp);
    setBusy(false);
    if (!r.ok) {
      setError(r.error);
      setRun(null);
      return;
    }
    if (r.ended) {
      setEnd({ score: r.score, best: r.best, isRecord: r.isRecord, reason: r.reason });
      setRun(null);
    } else {
      setRun({ ...run, puzzle: r.next, score: r.score, mistakes: r.mistakes });
    }
  }

  const left = run && now ? Math.max(0, run.endsAtLocal - now) : 0;
  const timeUp = !!run && now > 0 && left === 0;
  // Süre bitince sunucuya "süre doldu" de; sunucu kendi saatiyle kontrol edip yarışı kapatır
  useEffect(() => {
    if (!timeUp) return;
    const t = setTimeout(() => void answer([], true), 500);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- sadece süre sıfırlanınca
  }, [timeUp]);

  if (run) {
    const s = Math.ceil(left / 1000);
    return (
      <div className="flex flex-col gap-6 lg:flex-row">
        <QuickPuzzle key={run.puzzle.id} puzzle={run.puzzle} onDone={(p) => void answer(p)} disabled={busy || left === 0} />
        <div className="flex flex-col gap-4 lg:w-56">
          <div className={`rounded-xl p-4 text-center font-mono text-4xl tabular-nums ${s <= 15 ? "bg-red-600 text-white" : "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"}`}>
            {Math.floor(s / 60)}:{String(s % 60).padStart(2, "0")}
          </div>
          <div className="rounded-xl border border-zinc-200 p-4 text-center dark:border-zinc-800">
            <p className="text-sm text-zinc-500">Skor</p>
            <p className="text-4xl font-bold tabular-nums">{run.score}</p>
          </div>
          <div className="text-center text-2xl tracking-widest" aria-label={`${run.mistakes} hata`}>
            {Array.from({ length: 3 }, (_, i) => (
              <span key={i} className={i < run.mistakes ? "text-red-600" : "text-zinc-300 dark:text-zinc-700"}>✗</span>
            ))}
          </div>
          <p className="text-center text-xs text-zinc-500">Zorluk ~{run.puzzle.rating}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-5 rounded-xl border border-zinc-200 p-8 text-center dark:border-zinc-800">
      {end ? (
        <>
          <p className="text-sm text-zinc-500">{end.reason}</p>
          <p className="text-6xl font-bold tabular-nums">{end.score}</p>
          <p className={end.isRecord ? "font-semibold text-amber-600 dark:text-amber-400" : "text-zinc-500"}>
            {end.isRecord ? "🎉 Yeni kişisel rekor!" : `Rekorun: ${end.best}`}
          </p>
        </>
      ) : (
        <>
          <p className="text-2xl font-semibold">⚡ Bulmaca Yarışı</p>
          <p className="max-w-md text-sm text-zinc-500">Süre bitene kadar olabildiğince çok bulmaca çöz. Bulmacalar giderek zorlaşır. 3 hatada yarış biter.</p>
        </>
      )}
      <div className="flex gap-2">
        {(["RUSH3", "RUSH5"] as const).map((m) => (
          <button key={m} onClick={() => setMode(m)} className={`rounded-lg px-4 py-2 text-sm font-medium ${mode === m ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900" : "border border-zinc-300 dark:border-zinc-700"}`}>
            {m === "RUSH3" ? "3 dakika" : "5 dakika"} {bests[m] ? `· rekor ${bests[m]}` : ""}
          </button>
        ))}
      </div>
      <button onClick={start} disabled={busy} className="rounded-lg bg-green-600 px-8 py-3 text-lg font-semibold text-white disabled:opacity-60">
        {busy ? "Hazırlanıyor…" : end ? "Tekrar oyna" : "Başla"}
      </button>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <Link href="/bulmacalar/yaris" className="text-sm text-zinc-500 underline">Sıralamayı yenile</Link>
    </div>
  );
}

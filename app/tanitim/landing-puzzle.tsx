"use client";
// Tanıtım sayfasında giriş yapmadan çözülebilen günün bulmacası (kayıt tutulmaz)
import { useState } from "react";
import { QuickPuzzle } from "@/components/quick-puzzle";
import { startPosition, type PuzzleData } from "@/lib/puzzle-logic";

export function LandingPuzzle({ puzzle }: { puzzle: (PuzzleData & { id: string; rating: number }) | null }) {
  const [round, setRound] = useState(0);
  const [result, setResult] = useState<boolean | null>(null);
  if (!puzzle) return null;
  const side = startPosition(puzzle).solverColor === "w" ? "Beyaz" : "Siyah";
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xl shadow-zinc-900/5 dark:border-zinc-800 dark:bg-zinc-900">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm font-semibold">🧩 Günün bulmacası</p>
        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">Zorluk {puzzle.rating}</span>
      </div>
      <QuickPuzzle key={round} puzzle={puzzle} onDone={(_, ok) => setResult(ok)} />
      <div className="mt-3 flex min-h-9 items-center justify-between gap-3 text-sm">
        {result === null && <span className="text-zinc-500">{side} oynar ve kazanır. En iyi hamleyi bul!</span>}
        {result === true && <span className="font-semibold text-emerald-700 dark:text-emerald-400">Harika, doğru! 🎉 Kulübünüzde her gün yenisi.</span>}
        {result === false && <span className="font-semibold text-red-600">Olmadı — tekrar dene!</span>}
        {result !== null && (
          <button onClick={() => { setResult(null); setRound((r) => r + 1); }} className="shrink-0 rounded-lg border border-zinc-300 px-3 py-1.5 font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800">
            Tekrar
          </button>
        )}
      </div>
    </div>
  );
}

"use client";
// 13.2 Mini oyun oynatıcı: Kareyi bul · Taşın gidebileceği kareler · Hedef avı · En iyi hamle
// Bitince sonucu sunucuya gönderir; yıldızı sunucu hesaplar.
// Oyunların kendisi components/learn-games.tsx'te (18.2: müfredat bölümleri de kullanıyor).

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { BestMove, FindSquare, PieceMoves, ReachTarget, type GameResult as Result, SafeSquare } from "@/components/learn-games";
import { LevelType } from "@/lib/learn/types";
import { submitLevelAction } from "../../actions";

export function LevelPlayer({ level, worldId }: { level: { id: string; type: string; title: string; data: string; timeLimitSec: number | null }; worldId: string }) {
  const data = useMemo(() => JSON.parse(level.data), [level.data]);
  const [attempt, setAttempt] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [startedAt, setStartedAt] = useState(0);
  const [now, setNow] = useState(0);
  const [result, setResult] = useState<{ stars: number; best: number; nextLevelId: string | null } | { error: string } | null>(null);

  useEffect(() => {
    const t0 = Date.now();
    setStartedAt(t0); // eslint-disable-line react-hooks/set-state-in-effect -- deneme başlangıcı
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, [attempt]);

  const elapsed = startedAt && now ? now - startedAt : 0;
  const timeLeft = level.timeLimitSec ? Math.max(0, level.timeLimitSec * 1000 - elapsed) : null;
  const timedOut = timeLeft === 0 && !result;

  async function done(r: Result) {
    const res = await submitLevelAction(level.id, { ...r, timeMs: Date.now() - startedAt });
    setResult(res.ok ? res : { error: res.error });
  }
  const restart = () => { setResult(null); setMistakes(0); setAttempt((a) => a + 1); };

  if (result || timedOut) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-4 rounded-xl border border-zinc-200 bg-white shadow-sm dark:bg-zinc-900 p-8 text-center dark:border-zinc-800">
        {result && "stars" in result ? (
          <>
            <p className="text-5xl tracking-widest">{[1, 2, 3].map((s) => <span key={s} className={s <= result.stars ? "" : "opacity-20 grayscale"}>⭐</span>)}</p>
            <p className="text-xl font-semibold">{result.stars === 3 ? "Mükemmel!" : result.stars === 2 ? "Çok iyi!" : "Tamamlandı!"}</p>
            {result.best > result.stars && <p className="text-sm text-zinc-500">En iyi sonucun: {result.best} yıldız</p>}
          </>
        ) : (
          <p className="text-xl font-semibold">{timedOut ? "⏰ Süre doldu!" : (result as { error: string }).error}</p>
        )}
        <div className="flex flex-wrap justify-center gap-2">
          <button onClick={restart} className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium dark:border-zinc-700">Tekrar oyna</button>
          {result && "nextLevelId" in result && result.nextLevelId && (
            <Link href={`/ogren/seviye/${result.nextLevelId}`} className="rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white">Sonraki seviye →</Link>
          )}
          <Link href={`/ogren/${worldId}`} className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium dark:border-zinc-700">Dünyaya dön</Link>
        </div>
      </div>
    );
  }

  const common = { onDone: done, onMistake: () => setMistakes((m) => m + 1) };
  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
      <div key={attempt} className="flex-1">
        {level.type === LevelType.FIND_SQUARE && <FindSquare data={data} {...common} />}
        {level.type === LevelType.PIECE_MOVES && <PieceMoves data={data} {...common} />}
        {level.type === LevelType.REACH_TARGET && <ReachTarget data={data} onDone={done} />}
        {level.type === LevelType.BEST_MOVE && <BestMove data={data} {...common} />}
        {level.type === LevelType.SAFE_SQUARE && <SafeSquare data={data} {...common} />}
      </div>
      <div className="flex gap-3 lg:w-40 lg:flex-col">
        {timeLeft !== null && (
          <div className={`flex-1 rounded-xl p-3 text-center font-mono text-2xl tabular-nums ${timeLeft < 10_000 ? "bg-red-600 text-white" : "bg-brand text-white"}`}>
            {Math.ceil(timeLeft / 1000)} sn
          </div>
        )}
        <div className="flex-1 rounded-xl border border-zinc-200 bg-white shadow-sm dark:bg-zinc-900 p-3 text-center dark:border-zinc-800">
          <p className="text-xs text-zinc-500">Hata</p>
          <p className="text-2xl font-bold tabular-nums">{mistakes}</p>
        </div>
      </div>
    </div>
  );
}

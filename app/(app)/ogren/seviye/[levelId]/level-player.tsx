"use client";
// 13.2 Mini oyun oynatıcı: Kareyi bul · Taşın gidebileceği kareler · Hedef avı · En iyi hamle
// Bitince sonucu sunucuya gönderir; yıldızı sunucu hesaplar.

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { Chess, type Square } from "chess.js";
import { ChessBoard, type BoardMove } from "@/components/chess-board";
import { BAD_STYLE, LearnBoard, MARK_STYLE, OK_STYLE, STAR_STYLE } from "@/components/learn-board";
import {
  FILES, LevelType, acceptsMove, keepTurn, legalTargets,
  type BestMoveData, type FindSquareData, type PieceMovesData, type ReachTargetData,
} from "@/lib/learn/types";
import { submitLevelAction } from "../../actions";

type Result = { mistakes: number; moves?: number };
type Done = (r: Result) => void;
const EMPTY = "8/8/8/8/8/8/8/8 w - - 0 1";

// ── Kareyi bul ──
function FindSquare({ data, onDone, onMistake }: { data: FindSquareData; onDone: Done; onMistake: () => void }) {
  const files = data.files ?? FILES, ranks = data.ranks ?? "12345678";
  const pick = () => files[Math.floor(Math.random() * files.length)] + ranks[Math.floor(Math.random() * ranks.length)];
  const [target, setTarget] = useState(pick);
  const [round, setRound] = useState(1);
  const [flash, setFlash] = useState<Record<string, CSSProperties>>({});
  const mistakes = useRef(0);
  return (
    <div>
      <p className="mb-3 text-center text-3xl font-bold">{target} <span className="text-base font-normal text-zinc-500">({round}/{data.rounds})</span></p>
      <LearnBoard fen={EMPTY} showNotation={data.showCoords !== false} squareStyles={flash} onSquareClick={(sq) => {
        if (sq !== target) {
          mistakes.current++;
          onMistake();
          setFlash({ [sq]: BAD_STYLE });
          return;
        }
        setFlash({ [sq]: OK_STYLE });
        if (round >= data.rounds) return onDone({ mistakes: mistakes.current });
        setRound(round + 1);
        let n = pick();
        while (n === target && files.length * ranks.length > 1) n = pick();
        setTarget(n);
      }} />
    </div>
  );
}

// ── Taşın gidebileceği kareler ──
function PieceMoves({ data, onDone, onMistake }: { data: PieceMovesData; onDone: Done; onMistake: () => void }) {
  const [i, setI] = useState(0);
  const [marked, setMarked] = useState<string[]>([]);
  const [reveal, setReveal] = useState(false);
  const mistakes = useRef(0);
  const pos = data.positions[i];
  const correct = useMemo(() => legalTargets(pos.fen, pos.square), [pos]);
  const styles: Record<string, CSSProperties> = { [pos.square]: { boxShadow: "inset 0 0 0 4px #2563eb" } };
  for (const s of marked) styles[s] = reveal ? (correct.includes(s) ? OK_STYLE : BAD_STYLE) : MARK_STYLE;
  if (reveal) for (const s of correct) if (!marked.includes(s)) styles[s] = { ...OK_STYLE, opacity: 0.6 };

  function check() {
    const wrong = marked.filter((s) => !correct.includes(s)).length + correct.filter((s) => !marked.includes(s)).length;
    if (wrong > 0) {
      mistakes.current++;
      onMistake();
    }
    setReveal(true);
    setTimeout(() => {
      setReveal(false);
      setMarked([]);
      if (wrong > 0) return; // aynı pozisyonu tekrar dene
      if (i + 1 >= data.positions.length) onDone({ mistakes: mistakes.current });
      else setI(i + 1);
    }, wrong ? 1600 : 700);
  }
  return (
    <div>
      <p className="mb-3 text-center text-sm">Taşın gidebileceği <b>bütün</b> karelere tıkla, sonra “Kontrol et”. ({i + 1}/{data.positions.length})</p>
      <LearnBoard fen={pos.fen} squareStyles={styles} onSquareClick={(sq) => !reveal && sq !== pos.square && setMarked((m) => (m.includes(sq) ? m.filter((x) => x !== sq) : [...m, sq]))} />
      <button onClick={check} disabled={reveal} className="mt-3 w-full max-w-[560px] rounded-lg bg-brand py-2.5 font-medium text-white transition hover:brightness-110 disabled:opacity-50">Kontrol et ({marked.length})</button>
    </div>
  );
}

// ── Hedef avı ──
function ReachTarget({ data, onDone }: { data: ReachTargetData; onDone: Done }) {
  const color = data.fen.split(" ")[1] as "w" | "b";
  const [fen, setFen] = useState(data.fen);
  const [sq, setSq] = useState(data.square);
  const [left, setLeft] = useState(data.targets);
  const [moves, setMoves] = useState(0);
  const styles: Record<string, CSSProperties> = Object.fromEntries(left.map((t) => [t, STAR_STYLE]));
  styles[sq] = { boxShadow: "inset 0 0 0 4px #2563eb" };
  function go(from: string, to: string) {
    if (from !== sq || !legalTargets(fen, sq).includes(to)) return false;
    const c = new Chess(fen, { skipValidation: true });
    c.move({ from: from as Square, to: to as Square, promotion: "q" });
    const rest = left.filter((t) => t !== to);
    setFen(keepTurn(c.fen(), color));
    setSq(to);
    setLeft(rest);
    setMoves(moves + 1);
    if (rest.length === 0) setTimeout(() => onDone({ mistakes: 0, moves: moves + 1 }), 300);
    return true;
  }
  return (
    <div>
      <p className="mb-3 text-center text-sm">⭐ {data.targets.length - left.length}/{data.targets.length} · Hamle: <b>{moves}</b>{data.par ? ` · 3 yıldız için en fazla ${data.par}` : ""}</p>
      <LearnBoard fen={fen} squareStyles={styles} draggable onPieceDrop={go} onSquareClick={(to) => go(sq, to)} />
      <p className="mt-2 text-center text-xs text-zinc-500">Taşı sürükle ya da gideceği kareye tıkla.</p>
    </div>
  );
}

// ── En iyi hamle ──
function BestMove({ data, onDone, onMistake }: { data: BestMoveData; onDone: Done; onMistake: () => void }) {
  const [i, setI] = useState(0);
  const [msg, setMsg] = useState<string | null>(null);
  const mistakes = useRef(0);
  const pos = data.positions[i];
  const turn = new Chess(pos.fen).turn();
  const prompt = pos.prompt ?? ({ mate: "Mat et!", check: "Şah çek!", capture: "Taşı al!", exact: "En iyi hamleyi bul!" } as const)[pos.accept];
  function onMove(m: BoardMove) {
    if (!acceptsMove(pos, m.from + m.to + (m.promotion ?? ""))) {
      mistakes.current++;
      onMistake();
      setMsg("Olmadı, tekrar dene!");
      return false;
    }
    setMsg("Doğru! ✓");
    setTimeout(() => {
      setMsg(null);
      if (i + 1 >= data.positions.length) onDone({ mistakes: mistakes.current });
      else setI(i + 1);
    }, 600);
    return true;
  }
  return (
    <div>
      <p className="mb-3 text-center text-lg font-semibold">{prompt} <span className="text-sm font-normal text-zinc-500">({i + 1}/{data.positions.length})</span></p>
      <ChessBoard key={i} fen={pos.fen} orientation={turn === "w" ? "white" : "black"} onMove={onMove} movableColor={turn} showFlip={false} />
      <p className="mt-2 min-h-6 text-center text-sm font-medium" aria-live="polite">{msg}</p>
    </div>
  );
}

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

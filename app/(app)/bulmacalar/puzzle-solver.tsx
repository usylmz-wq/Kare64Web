"use client";
// 7.2 Bulmaca çözme ekranı: rakip hamlesi otomatik, doğru/yanlış kontrolü, ipucu, çözümü göster.

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Chess } from "chess.js";
import { ChessBoard, type BoardMove } from "@/components/chess-board";
import { isAcceptable, parseMoves, playUci, startPosition, uci, type PuzzleData } from "@/lib/puzzle-logic";
import { recordAttemptAction } from "./actions";

type Status = "play" | "wrong" | "solved" | "shown";

export function PuzzleSolver({
  puzzle,
  nextHref,
  backHref,
  backLabel = "Ödeve dön",
}: {
  puzzle: PuzzleData & { id: string };
  nextHref: string;
  backHref?: string;
  backLabel?: string;
}) {
  const moves = parseMoves(puzzle.moves);
  const start = startPosition(puzzle);
  const [fen, setFen] = useState(puzzle.fen);
  const [index, setIndex] = useState(start.index);
  const [lastMove, setLastMove] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>("play");
  const [hint, setHint] = useState<string | null>(null);
  const [result, setResult] = useState<string | null>(null);
  const played = useRef<string[]>([]);
  const recorded = useRef(false);
  const startedAt = useRef(0);

  // Açılış: (Lichess) rakibin ilk hamlesini biraz bekleyip oyna
  useEffect(() => {
    startedAt.current = performance.now();
    if (start.index === 0) return;
    const t = setTimeout(() => {
      setFen(start.fen);
      setLastMove(start.lastMove);
    }, 600);
    return () => clearTimeout(t);
  }, [start.fen, start.index, start.lastMove]);

  async function record(gaveUp: boolean) {
    if (recorded.current) return;
    recorded.current = true;
    const r = await recordAttemptAction(puzzle.id, played.current, performance.now() - startedAt.current, gaveUp);
    setResult(r.ok ? (r.solved ? "Çözüm kaydedildi ✓" : "Deneme kaydedildi") : r.error);
  }

  function onMove(m: BoardMove): boolean {
    if (status !== "play" || index >= moves.length) return false;
    const played1 = uci(m);
    if (!isAcceptable(fen, moves[index], played1)) {
      played.current.push(played1);
      setStatus("wrong");
      void record(false);
      return false; // taş geri döner
    }
    const chess = new Chess(fen);
    // Terfi bekleniyorsa beklenen taşa terfi et
    const u = moves[index].length === 5 && played1.slice(0, 4) === moves[index].slice(0, 4) ? moves[index] : played1;
    playUci(chess, u);
    played.current.push(u);
    setFen(chess.fen());
    setLastMove(u);
    setHint(null);

    const next = index + 1;
    if (chess.isCheckmate() || next >= moves.length) {
      setStatus("solved");
      void record(false);
      return true;
    }
    // Rakibin cevabı
    setTimeout(() => {
      playUci(chess, moves[next]);
      setFen(chess.fen());
      setLastMove(moves[next]);
      setIndex(next + 1);
    }, 450);
    setIndex(next);
    return true;
  }

  function showSolution() {
    void record(true);
    setStatus("shown");
    const chess = new Chess(fen);
    const rest = moves.slice(index);
    rest.forEach((m, i) =>
      setTimeout(() => {
        playUci(chess, m);
        setFen(chess.fen());
        setLastMove(m);
      }, 700 * (i + 1)),
    );
  }

  function retry() {
    setFen(start.fen);
    setIndex(start.index);
    setLastMove(start.lastMove);
    setStatus("play");
    setHint(null);
  }

  const solverName = start.solverColor === "w" ? "Beyaz" : "Siyah";

  return (
    <div className="flex flex-col gap-6 lg:flex-row">
      <ChessBoard
        fen={fen}
        orientation={start.solverColor === "w" ? "white" : "black"}
        onMove={status === "play" ? onMove : undefined}
        movableColor={start.solverColor}
        lastMove={lastMove}
        highlight={hint ? { [hint]: { backgroundColor: "rgba(34,197,94,.55)" } } : undefined}
      />
      <div className="flex flex-1 flex-col gap-3 lg:max-w-xs">
        <div
          className={`rounded-xl border p-4 ${
            status === "solved"
              ? "border-green-300 bg-green-50 dark:border-green-900 dark:bg-green-950/40"
              : status === "wrong"
                ? "border-red-300 bg-red-50 dark:border-red-900 dark:bg-red-950/40"
                : "border-zinc-200 dark:border-zinc-800"
          }`}
        >
          <p className="text-lg font-semibold" aria-live="polite">
            {status === "play" && `${solverName} oynar — en iyi hamleyi bul`}
            {status === "wrong" && "Yanlış hamle ✗"}
            {status === "solved" && "Doğru! Bulmaca çözüldü 🎉"}
            {status === "shown" && "Çözüm gösterildi"}
          </p>
          {result && <p className="mt-1 text-sm text-zinc-500">{result}</p>}
        </div>

        {status === "play" && (
          <div className="flex gap-2">
            <button onClick={() => setHint(moves[index]?.slice(0, 2) ?? null)} className="flex-1 rounded-lg border border-zinc-300 px-3 py-2 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900">
              💡 İpucu
            </button>
            <button onClick={showSolution} className="flex-1 rounded-lg border border-zinc-300 px-3 py-2 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900">
              Çözümü göster
            </button>
          </div>
        )}
        {status === "wrong" && (
          <div className="flex gap-2">
            <button onClick={retry} className="flex-1 rounded-lg border border-zinc-300 px-3 py-2 text-sm font-medium dark:border-zinc-700">Tekrar dene</button>
            <button onClick={showSolution} className="flex-1 rounded-lg border border-zinc-300 px-3 py-2 text-sm font-medium dark:border-zinc-700">Çözümü göster</button>
          </div>
        )}
        {status !== "play" && (
          <Link href={nextHref} className="rounded-lg bg-zinc-900 px-4 py-2.5 text-center font-medium text-white dark:bg-zinc-100 dark:text-zinc-900">
            {backHref ? backLabel : "Sıradaki bulmaca →"}
          </Link>
        )}
        {backHref && status === "play" && (
          <Link href={backHref} className="text-center text-sm text-zinc-500 hover:underline">← {backLabel}</Link>
        )}
      </div>
    </div>
  );
}

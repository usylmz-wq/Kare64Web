"use client";
// Hızlı bulmaca (yarış ve düello için): ipucu yok; yanlış hamlede hemen biter, doğru çözümde biter.
// Sonucu onDone ile üst bileşene verir; asıl doğrulamayı sunucu yapar.

import { useEffect, useRef, useState } from "react";
import { Chess } from "chess.js";
import { ChessBoard, type BoardMove } from "./chess-board";
import { isAcceptable, parseMoves, playUci, startPosition, uci, type PuzzleData } from "@/lib/puzzle-logic";

export function QuickPuzzle({
  puzzle,
  onDone,
  disabled,
}: {
  puzzle: PuzzleData & { id: string };
  onDone: (played: string[], correct: boolean) => void;
  disabled?: boolean;
}) {
  const moves = parseMoves(puzzle.moves);
  const start = startPosition(puzzle);
  const [fen, setFen] = useState(puzzle.fen);
  const [index, setIndex] = useState(start.index);
  const [lastMove, setLastMove] = useState<string | null>(null);
  const [flash, setFlash] = useState<"ok" | "bad" | null>(null);
  const played = useRef<string[]>([]);
  const done = useRef(false);

  useEffect(() => {
    if (start.index === 0) return;
    const t = setTimeout(() => {
      setFen(start.fen);
      setLastMove(start.lastMove);
    }, 300);
    return () => clearTimeout(t);
  }, [start.fen, start.index, start.lastMove]);

  function finish(correct: boolean) {
    if (done.current) return;
    done.current = true;
    setFlash(correct ? "ok" : "bad");
    setTimeout(() => onDone(played.current, correct), correct ? 250 : 500);
  }

  function onMove(m: BoardMove): boolean {
    if (done.current || index >= moves.length) return false;
    const p = uci(m);
    played.current.push(p);
    if (!isAcceptable(fen, moves[index], p)) {
      finish(false);
      return false;
    }
    const chess = new Chess(fen);
    const u = moves[index].length === 5 && p.slice(0, 4) === moves[index].slice(0, 4) ? moves[index] : p;
    played.current[played.current.length - 1] = u;
    playUci(chess, u);
    setFen(chess.fen());
    setLastMove(u);
    const next = index + 1;
    if (chess.isCheckmate() || next >= moves.length) {
      finish(true);
      return true;
    }
    setTimeout(() => {
      playUci(chess, moves[next]);
      setFen(chess.fen());
      setLastMove(moves[next]);
      setIndex(next + 1);
    }, 250);
    setIndex(next);
    return true;
  }

  return (
    <div className={`rounded-xl p-1 transition ${flash === "ok" ? "bg-green-500/40" : flash === "bad" ? "bg-red-500/40" : ""}`}>
      <ChessBoard
        fen={fen}
        orientation={start.solverColor === "w" ? "white" : "black"}
        onMove={disabled ? undefined : onMove}
        movableColor={start.solverColor}
        lastMove={lastMove}
        showFlip={false}
      />
      <p className="mt-2 text-center text-sm font-medium">{start.solverColor === "w" ? "Beyaz" : "Siyah"} oynar</p>
    </div>
  );
}

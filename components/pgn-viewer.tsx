"use client";
// 8.9 Hamle hamle ileri/geri oyun görüntüleyici (klavye ←/→ ile de çalışır)

import { useEffect, useMemo, useState } from "react";
import { Chess } from "chess.js";
import { ChessBoard } from "./chess-board";

export function PgnViewer({ moves, startFen, orientation = "white", pgn, fileName }: {
  moves: string[]; // UCI
  startFen?: string;
  orientation?: "white" | "black";
  pgn?: string | null;
  fileName?: string;
}) {
  // Her adımın konumu ve SAN gösterimi bir kez hesaplanır
  const { fens, san } = useMemo(() => {
    const chess = new Chess(startFen);
    const f = [chess.fen()];
    const s: string[] = [];
    for (const m of moves) {
      try {
        const mv = chess.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] });
        s.push(mv.san);
        f.push(chess.fen());
      } catch {
        break;
      }
    }
    return { fens: f, san: s };
  }, [moves, startFen]);
  const [ply, setPly] = useState(fens.length - 1);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") setPly((p) => Math.max(0, p - 1));
      if (e.key === "ArrowRight") setPly((p) => Math.min(fens.length - 1, p + 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fens.length]);

  const btn = "rounded-lg border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-100 disabled:opacity-40 dark:border-zinc-700 dark:hover:bg-zinc-900";

  return (
    <div className="flex flex-col gap-6 lg:flex-row">
      <div>
        <ChessBoard fen={fens[ply]} orientation={orientation} lastMove={ply > 0 ? moves[ply - 1] : null} />
        <div className="mt-2 flex gap-2">
          <button className={btn} onClick={() => setPly(0)} disabled={ply === 0} aria-label="Başa">⏮</button>
          <button className={btn} onClick={() => setPly((p) => p - 1)} disabled={ply === 0} aria-label="Geri">◀</button>
          <button className={btn} onClick={() => setPly((p) => p + 1)} disabled={ply === fens.length - 1} aria-label="İleri">▶</button>
          <button className={btn} onClick={() => setPly(fens.length - 1)} disabled={ply === fens.length - 1} aria-label="Sona">⏭</button>
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-3 lg:max-w-xs">
        <div className="max-h-96 overflow-auto rounded-xl border border-zinc-200 p-3 font-mono text-sm dark:border-zinc-800">
          <ol className="grid grid-cols-[2rem_1fr_1fr] gap-y-0.5">
            {Array.from({ length: Math.ceil(san.length / 2) }, (_, i) => (
              <li key={i} className="contents">
                <span className="text-zinc-400">{i + 1}.</span>
                {[0, 1].map((k) => {
                  const idx = i * 2 + k;
                  return idx < san.length ? (
                    <button key={k} onClick={() => setPly(idx + 1)} className={`rounded px-1 text-left ${ply === idx + 1 ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900" : "hover:bg-zinc-100 dark:hover:bg-zinc-800"}`}>
                      {san[idx]}
                    </button>
                  ) : <span key={k} />;
                })}
              </li>
            ))}
          </ol>
        </div>
        {pgn && (
          <a href={`data:application/x-chess-pgn;charset=utf-8,${encodeURIComponent(pgn)}`} download={fileName ?? "oyun.pgn"} className={`${btn} text-center`}>
            PGN indir
          </a>
        )}
      </div>
    </div>
  );
}

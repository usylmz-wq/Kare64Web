"use client";
// 7.4 Bulmaca oluşturma: pozisyonu FEN ile kur → çözümü tahtada iki taraf için de oyna → kaydet.

import { useState } from "react";
import { Chess } from "chess.js";
import { ChessBoard, type BoardMove } from "@/components/chess-board";
import { playUci, uci } from "@/lib/puzzle-logic";
import { ActionForm } from "../../action-form";
import { Field, inputClass, secondaryButtonClass } from "../../ui";
import { createPuzzleAction } from "../actions";

const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

export function PuzzleEditor({ themes, initialFen }: { themes: [string, string][]; initialFen?: string }) {
  const [fenInput, setFenInput] = useState(initialFen ?? START);
  const [startFen, setStartFen] = useState(initialFen ?? START);
  const [moves, setMoves] = useState<string[]>([]);
  const [fenError, setFenError] = useState<string | null>(null);

  const chess = new Chess(startFen);
  for (const m of moves) playUci(chess, m);
  const fen = chess.fen();

  function loadFen() {
    try {
      new Chess(fenInput.trim());
      setStartFen(fenInput.trim());
      setMoves([]);
      setFenError(null);
    } catch {
      setFenError("FEN geçersiz. Lichess tahta düzenleyicisinden (lichess.org/editor) kopyalayabilirsin.");
    }
  }

  function onMove(m: BoardMove) {
    setMoves((ms) => [...ms, uci(m)]);
    return true;
  }

  return (
    <div className="flex flex-col gap-6 lg:flex-row">
      <div>
        <ChessBoard fen={fen} orientation={new Chess(startFen).turn() === "w" ? "white" : "black"} onMove={onMove} lastMove={moves.at(-1)} />
      </div>
      <div className="flex flex-1 flex-col gap-4">
        <div>
          <p className="text-sm font-medium">1. Pozisyonu kur</p>
          <div className="mt-1.5 flex gap-2">
            <input value={fenInput} onChange={(e) => setFenInput(e.target.value)} className={`${inputClass} font-mono text-xs`} aria-label="FEN" />
            <button type="button" onClick={loadFen} className={secondaryButtonClass}>Yükle</button>
          </div>
          {fenError && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{fenError}</p>}
        </div>
        <div>
          <p className="text-sm font-medium">2. Çözümü tahtada oyna</p>
          <p className="text-xs text-zinc-500">Önce öğrencinin bulması gereken hamle, sonra rakibin cevabı… Son hamle öğrencinin olmalı.</p>
          <p className="mt-2 min-h-6 font-mono text-sm">{moves.join(" ") || "—"}</p>
          <div className="mt-1 flex gap-2">
            <button type="button" onClick={() => setMoves((ms) => ms.slice(0, -1))} disabled={!moves.length} className={secondaryButtonClass}>Geri al</button>
            <button type="button" onClick={() => setMoves([])} disabled={!moves.length} className={secondaryButtonClass}>Temizle</button>
          </div>
        </div>
        <ActionForm action={createPuzzleAction} submitLabel="3. Bulmacayı kaydet">
          <input type="hidden" name="fen" value={startFen} />
          <input type="hidden" name="moves" value={moves.join(" ")} />
          <Field label="Zorluk puanı"><input name="rating" type="number" min={400} max={3000} defaultValue={1200} className={`${inputClass} w-32`} /></Field>
          <fieldset>
            <legend className="text-sm font-medium">Temalar</legend>
            <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1">
              {themes.map(([k, label]) => (
                <label key={k} className="flex items-center gap-1.5 text-sm"><input type="checkbox" name="themes" value={k} /> {label}</label>
              ))}
            </div>
          </fieldset>
        </ActionForm>
      </div>
    </div>
  );
}

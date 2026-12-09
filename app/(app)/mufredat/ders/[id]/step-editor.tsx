"use client";
// 16.5 Adım editörü: 1) pozisyonu kur (tahta düzenleyici) → 2) hamleleri tahtada oyna → tür/başlık/açıklama → kaydet
// Anlatım: hamleler sunumda ▶ ile tek tek oynatılır. Soru: öğrenci ilk hamleyi bulur, rakip cevaplar…

import { useState } from "react";
import { Chess } from "chess.js";
import { ChessBoard, type BoardMove } from "@/components/chess-board";
import { playUci, uci } from "@/lib/puzzle-logic";
import { StepType, StepTypeLabel } from "@/lib/constants";
import { BoardEditor } from "../../../analiz/editor/board-editor";
import { ActionForm } from "../../../action-form";
import { Field, inputClass, secondaryButtonClass } from "../../../ui";
import { saveStepAction } from "../../actions";

const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
type Initial = { id: string; type: string; title: string; text: string | null; fen: string; moves: string };

// Hamle listesini okunur yaz: 1. Ke2 Kd7 2. Kxe4…
function toSan(fen: string, moves: string[]) {
  const c = new Chess(fen);
  const out: string[] = [];
  for (const m of moves) {
    const moveNo = c.moveNumber();
    const white = c.turn() === "w";
    const r = playUci(c, m);
    if (!r) break;
    out.push(white ? `${moveNo}. ${r.san}` : out.length === 0 ? `${moveNo}… ${r.san}` : r.san);
  }
  return out.join(" ");
}

export function StepEditor({ courseLessonId, initial, onCancelHref }: { courseLessonId: string; initial?: Initial; onCancelHref?: string }) {
  const [phase, setPhase] = useState<"setup" | "moves">(initial ? "moves" : "setup");
  const [startFen, setStartFen] = useState(initial?.fen ?? START);
  const [moves, setMoves] = useState<string[]>(initial?.moves ? initial.moves.split(" ").filter(Boolean) : []);
  const [type, setType] = useState(initial?.type ?? StepType.EXPLAIN);

  const chess = new Chess(startFen);
  for (const m of moves) playUci(chess, m);

  function onMove(m: BoardMove) {
    setMoves((ms) => [...ms, uci(m)]);
    return true;
  }

  const tab = (p: "setup" | "moves", label: string) => (
    <button type="button" onClick={() => setPhase(p)} className={`rounded-lg px-3 py-1.5 text-sm font-medium ${phase === p ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900" : "border border-zinc-300 dark:border-zinc-700"}`}>
      {label}
    </button>
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-2">
        {tab("setup", "1. Pozisyonu kur")}
        {tab("moves", "2. Hamleleri oyna")}
      </div>

      {phase === "setup" ? (
        <BoardEditor
          initialFen={startFen}
          onUse={(fen) => {
            setStartFen(fen);
            setMoves([]);
            setPhase("moves");
          }}
        />
      ) : (
        <div className="flex flex-col gap-6 lg:flex-row">
          <ChessBoard fen={chess.fen()} orientation={new Chess(startFen).turn() === "w" ? "white" : "black"} onMove={onMove} lastMove={moves.at(-1)} />
          <div className="flex flex-1 flex-col gap-3">
            <p className="text-sm text-zinc-500">
              {type === StepType.QUIZ
                ? "Önce öğrencinin bulacağı hamleyi oyna, sonra rakibin cevabını… Son hamle öğrencinin olmalı."
                : "Anlatacağın hamleleri sırayla oyna (iki taraf için de). Hamle oynamadan sadece pozisyon da gösterebilirsin."}
            </p>
            <p className="min-h-6 rounded-lg bg-zinc-50 p-2 font-mono text-sm dark:bg-zinc-900">{toSan(startFen, moves) || "— henüz hamle yok —"}</p>
            <div className="flex gap-2">
              <button type="button" onClick={() => setMoves((ms) => ms.slice(0, -1))} disabled={!moves.length} className={secondaryButtonClass}>Geri al</button>
              <button type="button" onClick={() => setMoves([])} disabled={!moves.length} className={secondaryButtonClass}>Temizle</button>
            </div>
          </div>
        </div>
      )}

      <ActionForm action={saveStepAction.bind(null, courseLessonId, initial?.id ?? null)} submitLabel={initial ? "Adımı kaydet" : "Adımı ekle"}>
        <input type="hidden" name="fen" value={startFen} />
        <input type="hidden" name="moves" value={moves.join(" ")} />
        <fieldset className="flex gap-4">
          <legend className="mb-1 text-sm font-medium">Adım türü</legend>
          {Object.values(StepType).map((t) => (
            <label key={t} className="flex items-center gap-1.5 text-sm">
              <input type="radio" name="type" value={t} checked={type === t} onChange={() => setType(t)} /> {StepTypeLabel[t]}
            </label>
          ))}
        </fieldset>
        <Field label="Başlık"><input name="title" required maxLength={200} defaultValue={initial?.title ?? ""} placeholder="Ör. Kale düz gider" className={inputClass} /></Field>
        <Field label="Açıklama (sunumda tahtanın yanında görünür)">
          <textarea name="text" rows={4} maxLength={4000} defaultValue={initial?.text ?? ""} placeholder="Ör. Kale yatay ve dikey istediği kadar gider, taşların üzerinden atlayamaz." className={inputClass} />
        </Field>
        {onCancelHref && <a href={onCancelHref} className="text-sm text-zinc-500 hover:underline">Vazgeç</a>}
      </ActionForm>
    </div>
  );
}

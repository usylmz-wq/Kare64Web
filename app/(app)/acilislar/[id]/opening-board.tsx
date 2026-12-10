"use client";
// 16.6 Açılış: hamle ağacında gezinti (+ eğitmen için varyant ekleme) ve öğrenci antrenmanı.
// Antrenman: öğrenci kendi rengini oynar, rakip ağaçtaki dallardan rastgele birini seçer.
// Ağaçta olmayan hamle = hata; aynı yerde 2 hatadan sonra ipucu (oynanacak taş yanar).

import { useEffect, useMemo, useState, useTransition, type CSSProperties } from "react";
import { ChessBoard, type BoardMove } from "@/components/chess-board";
import { childrenOf, formatSan, playLine, sanOf, startsWith } from "@/lib/opening-tree";
import { uci } from "@/lib/puzzle-logic";
import { addLineAction, deleteLineAction } from "../actions";

type Line = { id: string; moves: string };
const tabCls = (on: boolean) => `rounded-lg px-3 py-1.5 text-sm font-medium ${on ? "bg-brand text-white" : "border border-zinc-300 dark:border-zinc-700"}`;
const btn = "rounded-lg border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-100 disabled:opacity-40 dark:border-zinc-700 dark:hover:bg-zinc-900";

export function OpeningBoard({ openingId, color, lines, canEdit }: { openingId: string; color: "w" | "b"; lines: Line[]; canEdit: boolean }) {
  const [mode, setMode] = useState<"explore" | "train">(canEdit || lines.length === 0 ? "explore" : "train");
  const parsed = useMemo(() => lines.map((l) => l.moves.split(" ").filter(Boolean)), [lines]);
  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-2">
        <button type="button" className={tabCls(mode === "explore")} onClick={() => setMode("explore")}>🌳 Hamle ağacı</button>
        <button type="button" className={tabCls(mode === "train")} onClick={() => setMode("train")} disabled={lines.length === 0}>🎯 Antrenman</button>
      </div>
      {mode === "explore" ? (
        <Explorer openingId={openingId} color={color} lines={lines} parsed={parsed} canEdit={canEdit} />
      ) : (
        <Trainer color={color} parsed={parsed} />
      )}
    </div>
  );
}

// ── Gezinti + eğitmen editörü ──────────────────────
function Explorer({ openingId, color, lines, parsed, canEdit }: { openingId: string; color: "w" | "b"; lines: Line[]; parsed: string[][]; canEdit: boolean }) {
  const [path, setPath] = useState<string[]>([]);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const pos = playLine(path) ?? { fen: playLine([])!.fen, san: [] };
  const kids = childrenOf(parsed, path);
  const inTree = parsed.some((l) => startsWith(l, path));

  function onMove(m: BoardMove) {
    const u = uci(m);
    if (kids.some((k) => k.move === u) || canEdit) {
      setPath([...path, u]);
      setMsg(null);
      return true;
    }
    setMsg({ ok: false, text: "Bu hamle ağaçta yok." });
    return false;
  }

  function save() {
    start(async () => {
      const r = await addLineAction(openingId, path.join(" "));
      setMsg(r.error ? { ok: false, text: r.error } : { ok: true, text: r.success ?? "Kaydedildi." });
    });
  }

  return (
    <div className="flex flex-col gap-6 lg:flex-row">
      <ChessBoard fen={pos.fen} orientation={color === "w" ? "white" : "black"} onMove={onMove} lastMove={path.at(-1)} />
      <div className="flex min-w-0 flex-1 flex-col gap-4">
        <div>
          <p className="text-sm font-medium">Hamleler</p>
          <p className="mt-1 flex flex-wrap gap-1 font-mono text-sm">
            <button type="button" onClick={() => setPath([])} className="rounded px-1 hover:bg-zinc-100 dark:hover:bg-zinc-800">Başlangıç</button>
            {pos.san.map((s, i) => (
              <button key={i} type="button" onClick={() => setPath(path.slice(0, i + 1))} className={`rounded px-1 ${i === path.length - 1 ? "bg-brand text-white" : "hover:bg-zinc-100 dark:hover:bg-zinc-800"}`}>
                {i % 2 === 0 ? `${i / 2 + 1}. ` : ""}{s}
              </button>
            ))}
          </p>
          {!inTree && path.length > 0 && <p className="mt-1 text-xs text-amber-600 dark:text-amber-400">Yeni dal (henüz kaydedilmedi)</p>}
        </div>

        <div>
          <p className="text-sm font-medium">Sıradaki hamleler</p>
          {kids.length === 0 ? (
            <p className="mt-1 text-sm text-zinc-500">{path.length === 0 && parsed.length === 0 ? "Ağaç boş." : "Bu dal burada bitiyor."}</p>
          ) : (
            <div className="mt-1 flex flex-wrap gap-2">
              {kids.map((k) => (
                <button key={k.move} type="button" onClick={() => setPath([...path, k.move])} className={btn}>
                  {sanOf(pos.fen, k.move)} <span className="text-xs text-zinc-500">({k.count})</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex gap-2">
          <button type="button" className={btn} onClick={() => setPath(path.slice(0, -1))} disabled={!path.length}>◀ Geri</button>
          {canEdit && <button type="button" className={btn} onClick={save} disabled={pending || inTree || !path.length}>{pending ? "Kaydediliyor…" : "＋ Varyantı kaydet"}</button>}
        </div>
        {canEdit && <p className="text-xs text-zinc-500">Eğitmen: tahtada iki taraf için de hamle oyna, sonra “Varyantı kaydet”. Var olan bir daldan devam edersen ağaç dallanır.</p>}
        {msg && <p className={`text-sm ${msg.ok ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"}`}>{msg.text}</p>}

        {canEdit && lines.length > 0 && (
          <details>
            <summary className="cursor-pointer text-sm font-medium">Varyantlar ({lines.length})</summary>
            <ul className="mt-2 flex flex-col gap-1 text-sm">
              {lines.map((l, i) => (
                <li key={l.id} className="flex items-center justify-between gap-2">
                  <button type="button" onClick={() => setPath(parsed[i])} className="truncate text-left font-mono hover:underline">{formatSan(playLine(parsed[i])?.san ?? [])}</button>
                  <button
                    type="button"
                    className="shrink-0 text-xs text-red-600 hover:underline dark:text-red-400"
                    onClick={() => confirm("Bu varyant silinsin mi?") && start(async () => {
                      const r = await deleteLineAction(l.id);
                      if (r.error) setMsg({ ok: false, text: r.error });
                      else setPath([]);
                    })}
                  >
                    Sil
                  </button>
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
    </div>
  );
}

// ── Antrenman ──────────────────────────────────────
function Trainer({ color, parsed }: { color: "w" | "b"; parsed: string[][] }) {
  const [path, setPath] = useState<string[]>([]);
  const [mistakes, setMistakes] = useState(0);
  const [missHere, setMissHere] = useState(0); // bu konumdaki hata sayısı (ipucu için)
  const [wrongSq, setWrongSq] = useState<string | null>(null);
  const [round, setRound] = useState(0);
  const pos = playLine(path)!;
  const kids = childrenOf(parsed, path);
  const myTurn = pos.fen.split(" ")[1] === color;
  const finished = kids.length === 0;

  // Rakibin sırası: ağaçtaki dallardan rastgele biri
  useEffect(() => {
    if (finished || myTurn) return;
    const t = setTimeout(() => {
      const pick = kids[Math.floor(Math.random() * kids.length)].move;
      setPath((p) => [...p, pick]);
    }, 450);
    return () => clearTimeout(t);
  }, [path, finished, myTurn]); // eslint-disable-line react-hooks/exhaustive-deps

  function onMove(m: BoardMove) {
    const u = uci(m);
    if (kids.some((k) => k.move === u)) {
      setPath([...path, u]);
      setMissHere(0);
      return true;
    }
    setMistakes((x) => x + 1);
    setMissHere((x) => x + 1);
    setWrongSq(m.to);
    setTimeout(() => setWrongSq(null), 800);
    return false;
  }

  function restart() {
    setPath([]);
    setMistakes(0);
    setMissHere(0);
    setRound((r) => r + 1);
  }

  const highlight: Record<string, CSSProperties> = {};
  if (myTurn && !finished && missHere >= 2) highlight[kids[0].move.slice(0, 2)] = { backgroundColor: "rgba(34,197,94,.55)" };
  if (wrongSq) highlight[wrongSq] = { backgroundColor: "rgba(239,68,68,.6)" };

  return (
    <div className="flex flex-col gap-6 lg:flex-row">
      <ChessBoard key={round} fen={pos.fen} orientation={color === "w" ? "white" : "black"} onMove={finished ? undefined : onMove} movableColor={color} lastMove={path.at(-1)} highlight={highlight} showFlip={false} />
      <div className="flex flex-1 flex-col gap-3">
        {finished ? (
          <p className="text-2xl font-bold text-green-600 dark:text-green-400">✓ Varyant tamamlandı!</p>
        ) : (
          <p className="text-2xl font-bold">{myTurn ? "Senin sıran" : "Rakip düşünüyor…"}</p>
        )}
        <p className="text-sm text-zinc-500">Hata: {mistakes}{missHere >= 2 && !finished ? " · İpucu: yeşil kare" : ""}</p>
        <p className="font-mono text-sm">{formatSan(pos.san) || "—"}</p>
        <button type="button" className={`${btn} self-start`} onClick={restart}>{finished ? "▶ Yeni varyant" : "↺ Baştan"}</button>
        <p className="text-xs text-zinc-500">Kitaptaki hamleyi oyna. Rakip her seferinde farklı bir dal seçebilir.</p>
      </div>
    </div>
  );
}

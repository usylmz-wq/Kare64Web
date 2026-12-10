"use client";
// 16.4 Sunum modu: bulmacayı/pozisyonu akıllı tahtada sınıfa göster, çözümü adım adım aç.
// - Bulmaca: eğitmen tahtada hamle dener (öğrencinin söylediği) → doğruysa rakip cevap verir, yanlışsa kırmızı ✗
// - ▶ çözümün sonraki hamlesi · ◀ geri · 💡 ipucu (1: taş, 2: ok) · ↺ baştan · tam ekran
// - Serbest pozisyon (puzzle yok): iki renk de oynanabilir, sadece geri alma
// Klavye: → ▶ · ← ◀ · H ipucu · R baştan · F tam ekran · PageDown/PageUp sonraki/önceki bulmaca
// Not: burada kayıt tutulmaz (deneme/ilerleme yazılmaz), sadece gösterim.

import { useCallback, useEffect, useMemo, useState, type CSSProperties } from "react";
import Link from "next/link";
import { Chess } from "chess.js";
import { ChessBoard, type BoardMove } from "@/components/chess-board";
import { isAcceptable, parseMoves, playUci, startPosition, uci } from "@/lib/puzzle-logic";

// explain: müfredat anlatım adımı (hamleler sadece ▶ ile oynatılır, tahtada deneme yok) · title/text: adım başlığı ve açıklaması
export type PresentItem = { id: string; fen: string; moves: string; source: string | null; rating: number | null; themes: string[]; explain?: boolean; title?: string; text?: string | null };
type Step = { fen: string; lastMove: string | null };
type Status = "idle" | "right" | "wrong" | "solved";

const btn = "rounded-xl border border-zinc-600 px-4 py-3 text-lg font-medium text-zinc-100 hover:bg-zinc-800 disabled:opacity-40";

// goal: müfredat dersinin hedefi (18.4), ilk sayfada gösterilir
export function Presenter({ items, freeFen, title, backHref, goal }: { items: PresentItem[]; freeFen?: string; title: string; backHref: string; goal?: string | null }) {
  const [idx, setIdx] = useState(0);
  const item = items[idx] as PresentItem | undefined;
  const moves = useMemo(() => (item ? parseMoves(item.moves) : []), [item]);
  const start = useMemo(() => (item ? startPosition(item) : { fen: freeFen!, index: 0, lastMove: null, solverColor: new Chess(freeFen!).turn() }), [item, freeFen]);

  // history[k] = k. adımdaki konum; ply = sıradaki çözüm hamlesinin moves[] içindeki yeri
  const [history, setHistory] = useState<Step[]>([{ fen: start.fen, lastMove: start.lastMove }]);
  const [status, setStatus] = useState<Status>("idle");
  const [hint, setHint] = useState(0);
  const [wrongSq, setWrongSq] = useState<string | null>(null);

  const current = history[history.length - 1];
  const ply = start.index + history.length - 1;
  const done = !!item && ply >= moves.length;
  const explain = !!item?.explain;
  const next = item && !done ? moves[ply] : null;

  const reset = useCallback(() => {
    setHistory([{ fen: start.fen, lastMove: start.lastMove }]);
    setStatus("idle");
    setHint(0);
    setWrongSq(null);
  }, [start]);
  useEffect(reset, [reset]); // bulmaca değişince baştan

  const push = useCallback((u: string, from: Step[]) => {
    const chess = new Chess(from[from.length - 1].fen);
    if (!playUci(chess, u)) return from;
    return [...from, { fen: chess.fen(), lastMove: u }];
  }, []);

  // ▶ Sonraki hamle: çözümü bir yarım hamle ilerlet
  const reveal = useCallback(() => {
    if (!next) return;
    const h = push(next, history);
    setHistory(h);
    setHint(0);
    setStatus(start.index + h.length - 1 >= moves.length ? "solved" : "idle");
  }, [next, history, push, start.index, moves.length]);

  const back = useCallback(() => {
    if (history.length <= 1) return;
    setHistory(history.slice(0, -1));
    setStatus("idle");
    setHint(0);
  }, [history]);

  // Tahtada oynanan hamle
  function onMove(m: BoardMove): boolean {
    const played = uci(m);
    if (!item) {
      setHistory(push(played, history)); // serbest pozisyon
      return true;
    }
    if (!next) return false;
    if (!isAcceptable(current.fen, next, played)) {
      setStatus("wrong");
      setWrongSq(m.to);
      setTimeout(() => setWrongSq(null), 900);
      return false;
    }
    let h = push(played, history);
    setHint(0);
    if (start.index + h.length - 1 >= moves.length) {
      setHistory(h);
      setStatus("solved");
      return true;
    }
    setHistory(h);
    setStatus("right");
    // Rakibin cevabı kısa bir beklemeyle
    const reply = moves[start.index + h.length - 1];
    setTimeout(() => {
      h = push(reply, h);
      setHistory(h);
      setStatus(start.index + h.length - 1 >= moves.length ? "solved" : "right");
    }, 600);
    return true;
  }

  const go = useCallback((d: number) => setIdx((i) => Math.min(items.length - 1, Math.max(0, i + d))), [items.length]);
  const fullscreen = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {});

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement) return;
      if (e.key === "ArrowRight") reveal();
      else if (e.key === "ArrowLeft") back();
      else if ((e.key === "h" || e.key === "H") && !explain) setHint((x) => Math.min(2, x + 1));
      else if (e.key === "r" || e.key === "R") reset();
      else if (e.key === "f" || e.key === "F") fullscreen();
      else if (e.key === "PageDown") go(1);
      else if (e.key === "PageUp") go(-1);
      else return;
      e.preventDefault();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [reveal, back, reset, go, explain]);

  const highlight: Record<string, CSSProperties> = {};
  if (next && hint >= 1) highlight[next.slice(0, 2)] = { backgroundColor: "rgba(34, 197, 94, 0.55)" };
  if (wrongSq) highlight[wrongSq] = { backgroundColor: "rgba(239, 68, 68, 0.6)" };

  const turn = new Chess(current.fen).turn();
  const solverName = start.solverColor === "w" ? "Beyaz" : "Siyah";
  const message = !item
    ? `Sıra: ${turn === "w" ? "Beyaz" : "Siyah"}`
    : explain ? (moves.length === 0 ? "" : done ? "✓ Adım bitti" : `Sıra: ${turn === "w" ? "Beyaz" : "Siyah"}`)
    : status === "solved" ? "✓ Çözüldü!"
    : status === "wrong" ? "✗ Olmadı, tekrar dene"
    : status === "right" ? "✓ Doğru! Devam…"
    : `${solverName} oynar`;
  const msgColor = (explain && done) || status === "solved" || status === "right" ? "text-green-400" : status === "wrong" ? "text-red-400" : "text-zinc-100";

  return (
    <div className="flex min-h-screen flex-col gap-4 bg-zinc-950 p-4 text-zinc-100 lg:flex-row lg:items-center lg:justify-center lg:gap-8">
      <ChessBoard
        key={item?.id ?? "free"}
        fen={current.fen}
        orientation={start.solverColor === "w" ? "white" : "black"}
        onMove={item && (done || explain) ? undefined : onMove} // çözüldükten sonra ve anlatımda tahta kilitli
        movableColor={item ? start.solverColor : null}
        lastMove={current.lastMove}
        highlight={highlight}
        arrows={next && hint >= 2 ? [next] : undefined}
        showFlip={false}
        sizeClass="w-full lg:w-[min(calc(100vh-2rem),calc(100vw-26rem))]"
      />

      <aside className="flex w-full flex-col gap-4 lg:w-80">
        <div className="flex items-center justify-between text-sm text-zinc-400">
          <Link href={backHref} className="hover:underline">← Çık</Link>
          <span>{title}</span>
        </div>
        {items.length > 1 && (
          <div className="flex items-center justify-between">
            <button className={btn} onClick={() => go(-1)} disabled={idx === 0} aria-label="Önceki">⟨</button>
            <span className="text-2xl font-semibold tabular-nums">{idx + 1} / {items.length}</span>
            <button className={btn} onClick={() => go(1)} disabled={idx === items.length - 1} aria-label="Sonraki">⟩</button>
          </div>
        )}
        {goal && idx === 0 && <p className="rounded-lg bg-white/10 px-3 py-2 text-lg"><span aria-hidden>🎯</span> <b>Hedef:</b> {goal}</p>}
        {item?.title && <h1 className="text-3xl font-bold">{item.title}</h1>}
        {item?.text && <p className="whitespace-pre-wrap text-xl leading-relaxed text-zinc-200">{item.text}</p>}
        {message && <p className={`${item?.title ? "text-2xl" : "text-4xl"} font-bold ${msgColor}`} aria-live="polite">{message}</p>}
        {item && !explain && (item.rating || item.themes.length > 0) && (
          <p className="text-sm text-zinc-400">
            {item.rating ? `Zorluk ${item.rating}` : ""}{item.themes.length ? ` · ${item.themes.join(", ")}` : ""}
          </p>
        )}

        <div className="grid grid-cols-2 gap-2">
          <button className={btn} onClick={back} disabled={history.length <= 1}>◀ Geri</button>
          {item && <button className={btn} onClick={reveal} disabled={!next}>Hamle ▶</button>}
          {item && !explain && <button className={btn} onClick={() => setHint((x) => Math.min(2, x + 1))} disabled={!next || hint >= 2}>💡 İpucu{hint ? ` ${hint}/2` : ""}</button>}
          <button className={btn} onClick={reset}>↺ Baştan</button>
          <button className={`${btn} col-span-2`} onClick={fullscreen}>⛶ Tam ekran</button>
        </div>
        <p className="text-xs text-zinc-500">Klavye: → hamle · ← geri · H ipucu · R baştan · F tam ekran{items.length > 1 ? " · PgDn/PgUp sonraki/önceki" : ""}</p>
      </aside>
    </div>
  );
}

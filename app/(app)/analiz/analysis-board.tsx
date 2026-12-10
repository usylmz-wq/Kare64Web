"use client";
// 14.1 Analiz tahtası (Stockfish, tarayıcıda) + 14.3 oyun incelemesi (hata/kaçırılan taktik)

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Chess } from "chess.js";
import { ChessBoard, type BoardMove } from "@/components/chess-board";
import { createEngine, formatEval, toCp, toSan, whitePercent, type Eval } from "@/lib/engine-client";

const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
type Review = { evals: (Eval | null)[]; best: (string | null)[]; progress: number; done: boolean };
const MARK = (loss: number) => (loss >= 300 ? "??" : loss >= 150 ? "?" : loss >= 70 ? "?!" : "");
const MARK_CLASS: Record<string, string> = { "??": "text-red-600", "?": "text-orange-500", "?!": "text-amber-500" };

export function AnalysisBoard({ initialFen, initialMoves = [], title, canMakePuzzle }: { initialFen?: string; initialMoves?: string[]; title?: string; canMakePuzzle?: boolean }) {
  const [startFen, setStartFen] = useState(initialFen ?? START);
  const [moves, setMoves] = useState<string[]>(initialMoves);
  const [ply, setPly] = useState(initialMoves.length);
  const [engineOn, setEngineOn] = useState(true);
  const [ev, setEv] = useState<Eval | null>(null);
  const [review, setReview] = useState<Review | null>(null);
  const [input, setInput] = useState("");
  const [inputError, setInputError] = useState<string | null>(null);
  const engine = useRef<ReturnType<typeof createEngine> | null>(null);

  const { fens, san } = useMemo(() => {
    const c = new Chess(startFen);
    const f = [c.fen()];
    for (const m of moves) {
      try { c.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] }); f.push(c.fen()); } catch { break; }
    }
    return { fens: f, san: toSan(startFen, moves) };
  }, [startFen, moves]);
  const fen = fens[Math.min(ply, fens.length - 1)];
  const reviewing = !!review && !review.done;

  useEffect(() => {
    engine.current = createEngine();
    return () => engine.current?.destroy();
  }, []);

  // Canlı analiz: pozisyon değişince yeniden düşün (inceleme sırasında kapalı)
  useEffect(() => {
    if (!engineOn || reviewing || !engine.current) return;
    let alive = true;
    void engine.current.analyze(fen, { depth: 18 }, (e) => alive && setEv(e));
    return () => { alive = false; engine.current?.stop(); };
  }, [fen, engineOn, reviewing]);

  function onMove(m: BoardMove) {
    const u = m.from + m.to + (m.promotion ?? "");
    setMoves([...moves.slice(0, ply), u]); // önceki bir konumdan oynanırsa devamı değişir
    setPly(ply + 1);
    setReview(null);
    return true;
  }

  async function runReview() {
    if (!engine.current || fens.length < 2) return;
    const r: Review = { evals: [], best: [], progress: 0, done: false };
    setReview({ ...r });
    for (let i = 0; i < fens.length; i++) {
      const res = await engine.current.analyze(fens[i], { depth: 12 });
      r.evals[i] = res.eval;
      r.best[i] = res.best;
      r.progress = Math.round(((i + 1) / fens.length) * 100);
      setReview({ ...r });
    }
    setReview({ ...r, done: true });
  }

  // Her hamlenin, hamleyi yapan için kaybettirdiği değer
  const marks = useMemo(() => {
    if (!review?.done) return [];
    return moves.map((_, i) => {
      const a = Math.max(-1000, Math.min(1000, toCp(review.evals[i]))), b = Math.max(-1000, Math.min(1000, toCp(review.evals[i + 1])));
      const whiteMoved = fens[i].split(" ")[1] === "w";
      const loss = whiteMoved ? a - b : b - a;
      return { loss, mark: MARK(loss) };
    });
  }, [review, moves, fens]);

  function load() {
    setInputError(null);
    const text = input.trim();
    try {
      if (/^\s*(\[|1\.)/.test(text)) {
        const c = new Chess();
        c.loadPgn(text);
        const hist = c.history({ verbose: true });
        setStartFen(hist[0]?.before ?? START);
        setMoves(hist.map((h) => h.from + h.to + (h.promotion ?? "")));
        setPly(hist.length);
      } else {
        new Chess(text);
        setStartFen(text);
        setMoves([]);
        setPly(0);
      }
      setReview(null);
      setInput("");
    } catch {
      setInputError("FEN veya PGN okunamadı.");
    }
  }

  const btn = "rounded-lg border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-100 disabled:opacity-40 dark:border-zinc-700 dark:hover:bg-zinc-900";
  const pct = whitePercent(ev);
  const bestArrow = engineOn && !reviewing && ev?.pv[0] ? [ev.pv[0]] : undefined;

  return (
    <div className="flex flex-col gap-6 lg:flex-row">
      <div className="flex gap-2">
        {/* Değerlendirme çubuğu: beyaz alttan dolar */}
        <div className="relative w-5 overflow-hidden rounded bg-zinc-800" title={`Değerlendirme: ${formatEval(ev)}`} aria-label={`Değerlendirme ${formatEval(ev)}`}>
          <div className="absolute inset-x-0 bottom-0 bg-zinc-100 transition-all duration-500" style={{ height: `${engineOn ? pct : 50}%` }} />
        </div>
        <div>
          <ChessBoard fen={fen} onMove={onMove} lastMove={ply > 0 ? moves[ply - 1] : null} arrows={bestArrow} />
          <div className="mt-2 flex flex-wrap gap-2">
            <button className={btn} onClick={() => setPly(0)} disabled={ply === 0} aria-label="Başa">⏮</button>
            <button className={btn} onClick={() => setPly(ply - 1)} disabled={ply === 0} aria-label="Geri">◀</button>
            <button className={btn} onClick={() => setPly(ply + 1)} disabled={ply >= fens.length - 1} aria-label="İleri">▶</button>
            <button className={btn} onClick={() => setPly(fens.length - 1)} disabled={ply >= fens.length - 1} aria-label="Sona">⏭</button>
          </div>
        </div>
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-3 lg:max-w-sm">
        {title && <p className="font-semibold">{title}</p>}
        <div className="rounded-xl border border-zinc-200 bg-white shadow-sm dark:bg-zinc-900 p-3 dark:border-zinc-800">
          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 text-sm font-medium">
              <input type="checkbox" checked={engineOn} onChange={(e) => setEngineOn(e.target.checked)} /> Stockfish
            </label>
            <span className="font-mono text-lg font-semibold tabular-nums">{engineOn ? formatEval(ev) : "—"}</span>
          </div>
          {engineOn && ev && (
            <p className="mt-1 text-xs text-zinc-500">
              Derinlik {ev.depth} · <span className="font-mono text-zinc-700 dark:text-zinc-300">{ev.pvSan.join(" ")}</span>
            </p>
          )}
        </div>

        <div className="max-h-72 overflow-auto rounded-xl border border-zinc-200 bg-white shadow-sm dark:bg-zinc-900 p-3 font-mono text-sm dark:border-zinc-800">
          {san.length === 0 ? <span className="text-zinc-400">Tahtada hamle yap ya da PGN yükle</span> : (
            <ol className="grid grid-cols-[2rem_1fr_1fr] gap-y-0.5">
              {Array.from({ length: Math.ceil(san.length / 2) }, (_, i) => (
                <li key={i} className="contents">
                  <span className="text-zinc-400">{i + 1}.</span>
                  {[0, 1].map((k) => {
                    const idx = i * 2 + k;
                    if (idx >= san.length) return <span key={k} />;
                    const mk = marks[idx]?.mark;
                    return (
                      <button key={k} onClick={() => setPly(idx + 1)} className={`rounded px-1 text-left ${ply === idx + 1 ? "bg-brand text-white" : "hover:bg-zinc-100 dark:hover:bg-zinc-800"}`}>
                        {san[idx]}{mk && <span className={`ml-0.5 font-bold ${ply === idx + 1 ? "" : MARK_CLASS[mk]}`}>{mk}</span>}
                      </button>
                    );
                  })}
                </li>
              ))}
            </ol>
          )}
        </div>

        {/* 14.3 Oyun incelemesi */}
        {moves.length > 1 && (
          <div className="rounded-xl border border-zinc-200 bg-white shadow-sm dark:bg-zinc-900 p-3 dark:border-zinc-800">
            {!review ? (
              <button onClick={runReview} className="w-full rounded-lg bg-brand py-2 text-sm font-medium text-white transition hover:brightness-110">🔍 Oyunu incele (hataları bul)</button>
            ) : !review.done ? (
              <div>
                <p className="text-sm">İnceleniyor… %{review.progress}</p>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800"><div className="h-full bg-green-600 transition-all" style={{ width: `${review.progress}%` }} /></div>
              </div>
            ) : (
              <div className="text-sm">
                {(["w", "b"] as const).map((side) => {
                  const own = marks.filter((_, i) => fens[i].split(" ")[1] === side);
                  return (
                    <p key={side}>
                      {side === "w" ? "Beyaz" : "Siyah"}: <span className="text-red-600">{own.filter((m) => m.mark === "??").length} büyük hata</span> · <span className="text-orange-500">{own.filter((m) => m.mark === "?").length} hata</span> · <span className="text-amber-500">{own.filter((m) => m.mark === "?!").length} şüpheli</span>
                    </p>
                  );
                })}
                <ul className="mt-2 flex max-h-40 flex-col gap-1 overflow-auto">
                  {marks.map((m, i) => (m.mark === "??" || m.mark === "?") && (
                    <li key={i}>
                      <button onClick={() => setPly(i)} className="text-left hover:underline">
                        {Math.floor(i / 2) + 1}{i % 2 ? "…" : "."} {san[i]}<b className={MARK_CLASS[m.mark]}>{m.mark}</b> → daha iyisi: <b>{review.best[i] ? toSan(fens[i], [review.best[i]!])[0] : "?"}</b>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        <div className="flex flex-col gap-2">
          <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={3} placeholder="FEN veya PGN yapıştır" className="rounded-lg border border-zinc-300 bg-white px-3 py-2 font-mono text-xs dark:border-zinc-700 dark:bg-zinc-900" />
          {inputError && <p className="text-sm text-red-600">{inputError}</p>}
          <div className="flex flex-wrap gap-2">
            <button onClick={load} disabled={!input.trim()} className={btn}>Yükle</button>
            <button onClick={() => { setStartFen(START); setMoves([]); setPly(0); setReview(null); }} className={btn}>Yeni</button>
            <button onClick={() => navigator.clipboard?.writeText(fen)} className={btn}>FEN kopyala</button>
            <Link href={`/analiz/editor?fen=${encodeURIComponent(fen)}`} className={btn}>Düzenle</Link>
            {canMakePuzzle && <Link href={`/bulmacalar/yeni?fen=${encodeURIComponent(fen)}`} className={btn}>Bulmaca yap</Link>}
          </div>
        </div>
        <p className="text-xs text-zinc-500">
          Motor: <a href="https://stockfishchess.org" className="underline" target="_blank" rel="noopener noreferrer">Stockfish</a> (GPL-3.0,{" "}
          <a href="https://github.com/official-stockfish/Stockfish" className="underline" target="_blank" rel="noopener noreferrer">kaynak kod</a>) — analiz senin cihazında çalışır.
        </p>
      </div>
    </div>
  );
}

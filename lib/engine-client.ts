"use client";
// lib/engine-client.ts — 14.1 Tarayıcıda Stockfish (Web Worker, UCI protokolü).
// Değerlendirme her zaman BEYAZ açısından verilir (+ beyaz iyi, − siyah iyi).

import { Chess } from "chess.js";

export type Eval = { depth: number; cp: number | null; mate: number | null; pv: string[]; pvSan: string[] };

export function createEngine() {
  const worker = new Worker("/stockfish/stockfish-19-lite-single.js");
  worker.postMessage("uci");
  worker.postMessage("setoption name Hash value 32");
  worker.postMessage("isready");

  let listener: ((line: string) => void) | null = null;
  // Motor yüklenmeden gönderilen komutlar kaybolabilir → "readyok" gelene kadar bekle
  let markReady: () => void = () => {};
  const ready = new Promise<void>((r) => (markReady = r));
  worker.onmessage = (e) => {
    const line = String(e.data);
    if (line === "readyok") markReady();
    listener?.(line);
  };

  // Bir pozisyonu analiz et: her derinlikte onInfo çağrılır; bitince en iyi hamle ve son değerlendirme döner
  function analyze(fen: string, opts: { depth?: number; movetime?: number }, onInfo?: (ev: Eval) => void) {
    return new Promise<{ best: string | null; eval: Eval | null }>((resolve) => {
      const turn = fen.split(" ")[1] === "b" ? -1 : 1; // motor sırası gelen taraf açısından konuşur
      let last: Eval | null = null;
      listener = (line) => {
        if (line.startsWith("info") && line.includes(" pv ") && !line.includes("multipv 2")) {
          const depth = Number(line.match(/ depth (\d+)/)?.[1] ?? 0);
          const cp = line.match(/ score cp (-?\d+)/);
          const mate = line.match(/ score mate (-?\d+)/);
          const pv = line.split(" pv ")[1].trim().split(" ");
          last = { depth, cp: cp ? Number(cp[1]) * turn : null, mate: mate ? Number(mate[1]) * turn : null, pv, pvSan: toSan(fen, pv.slice(0, 8)) };
          onInfo?.(last);
        } else if (line.startsWith("bestmove")) {
          listener = null;
          const best = line.split(" ")[1];
          resolve({ best: best && best !== "(none)" ? best : null, eval: last });
        }
      };
      void ready.then(() => {
        worker.postMessage("stop");
        worker.postMessage(`position fen ${fen}`);
        worker.postMessage(opts.movetime ? `go movetime ${opts.movetime}` : `go depth ${opts.depth ?? 16}`);
      });
    });
  }

  return {
    analyze,
    // 23.8 Bot gücü: Stockfish "Skill Level" 0 (en zayıf) – 20 (tam güç)
    setSkill: (level: number) => void ready.then(() => worker.postMessage(`setoption name Skill Level value ${Math.max(0, Math.min(20, Math.round(level)))}`)),
    stop: () => worker.postMessage("stop"),
    destroy: () => worker.terminate(),
  };
}

export function toSan(fen: string, uciMoves: string[]) {
  const c = new Chess(fen);
  const out: string[] = [];
  for (const u of uciMoves) {
    try {
      out.push(c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }).san);
    } catch {
      break;
    }
  }
  return out;
}

// Puanı santipiyondan beyazın kazanma yüzdesine çevir (değerlendirme çubuğu için)
export function whitePercent(e: Pick<Eval, "cp" | "mate"> | null) {
  if (!e) return 50;
  if (e.mate !== null) return e.mate > 0 ? 100 : 0;
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368 * (e.cp ?? 0))) - 1);
}

export function formatEval(e: Pick<Eval, "cp" | "mate"> | null) {
  if (!e) return "…";
  if (e.mate !== null) return `#${e.mate}`;
  const v = (e.cp ?? 0) / 100;
  return `${v > 0 ? "+" : ""}${v.toFixed(1)}`;
}

// Hamlenin hamleyi yapan için kaybettirdiği puan (santipiyon). Mat skorları büyük sayıya çevrilir.
export function toCp(e: Pick<Eval, "cp" | "mate"> | null) {
  if (!e) return 0;
  if (e.mate !== null) return e.mate > 0 ? 10000 - e.mate * 100 : -10000 - e.mate * 100;
  return e.cp ?? 0;
}

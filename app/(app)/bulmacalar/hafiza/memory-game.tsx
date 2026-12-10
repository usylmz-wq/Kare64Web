"use client";
// 17.7 Hafıza oyunu: göster → taşlar kaybolur → öğrenci yerleştirir → kontrol.
// Her seviyede taş sayısı artar, gösterme süresi kısalır. 3 can: yanlışta can gider, aynı seviyede yeni pozisyon gelir.
// İlk seviyeler az taşlı rastgele pozisyon; sonra bulmaca havuzundan gerçek oyun pozisyonları.

import { useEffect, useState } from "react";
import { BAD_STYLE, LearnBoard, OK_STYLE } from "@/components/learn-board";
import type { CSSProperties } from "react";

const LEVELS: { pieces: number; sec: number }[] = [
  { pieces: 3, sec: 8 }, { pieces: 4, sec: 8 }, { pieces: 5, sec: 8 }, { pieces: 6, sec: 8 },
  { pieces: 7, sec: 7 }, { pieces: 8, sec: 7 }, { pieces: 10, sec: 7 }, { pieces: 12, sec: 7 },
  { pieces: 14, sec: 6 }, { pieces: 16, sec: 6 }, { pieces: 18, sec: 6 }, { pieces: 20, sec: 5 },
  { pieces: 24, sec: 5 }, { pieces: 28, sec: 5 }, { pieces: 32, sec: 5 },
];
const LIVES = 3;
const BEST_KEY = "kare64.hafiza.rekor";
const PIECES = ["K", "Q", "R", "B", "N", "P", "k", "q", "r", "b", "n", "p"];
const GLYPH: Record<string, string> = { K: "♔", Q: "♕", R: "♖", B: "♗", N: "♘", P: "♙", k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟" };
const FILES = "abcdefgh";
const MISSING_STYLE: CSSProperties = { boxShadow: "inset 0 0 0 4px rgba(239,68,68,.8)" };

type Pos = Map<string, string>;

function parse(placement: string): Pos {
  const map: Pos = new Map();
  placement.split("/").forEach((row, r) => {
    let f = 0;
    for (const ch of row) {
      if (/\d/.test(ch)) f += Number(ch);
      else map.set(FILES[f++] + (8 - r), ch);
    }
  });
  return map;
}
function build(map: Pos) {
  return Array.from({ length: 8 }, (_, r) => {
    let s = "", empty = 0;
    for (let f = 0; f < 8; f++) {
      const p = map.get(FILES[f] + (8 - r));
      if (p) { if (empty) s += empty; empty = 0; s += p; } else empty++;
    }
    return s + (empty || "");
  }).join("/");
}
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];

// Az taşlı rastgele ama "makul" pozisyon: iki şah yan yana değil, piyon 1. ve 8. sırada değil
function randomPosition(n: number): Pos {
  const map: Pos = new Map();
  const sq = (minRank = 1, maxRank = 8) => {
    for (;;) {
      const s = pick([...FILES]) + (minRank + Math.floor(Math.random() * (maxRank - minRank + 1)));
      if (!map.has(s)) return s;
    }
  };
  const wk = sq();
  map.set(wk, "K");
  for (;;) {
    const bk = sq();
    if (Math.abs(bk.charCodeAt(0) - wk.charCodeAt(0)) > 1 || Math.abs(Number(bk[1]) - Number(wk[1])) > 1) { map.set(bk, "k"); break; }
  }
  const pool = ["P", "P", "P", "N", "B", "R", "Q", "p", "p", "p", "n", "b", "r", "q"];
  while (map.size < n) {
    const p = pick(pool);
    map.set(p.toLowerCase() === "p" ? sq(2, 7) : sq(), p);
  }
  return map;
}

function positionFor(level: number, placements: string[], used: Set<string>): Pos {
  const n = LEVELS[level].pieces;
  if (n <= 8) return randomPosition(n);
  const count = (p: string) => p.replace(/[^a-zA-Z]/g, "").length;
  // Taş sayısı en yakın, daha önce gösterilmemiş gerçek pozisyon
  const fresh = placements.filter((p) => !used.has(p));
  const close = fresh.filter((p) => Math.abs(count(p) - n) <= 1);
  const choice = close.length ? pick(close) : fresh.sort((a, b) => Math.abs(count(a) - n) - Math.abs(count(b) - n))[0];
  return choice ? parse(choice) : randomPosition(Math.min(n, 16));
}

type Phase = "intro" | "show" | "recall" | "result" | "over";

export function MemoryGame({ placements }: { placements: string[] }) {
  const [phase, setPhase] = useState<Phase>("intro");
  const [level, setLevel] = useState(0);
  const [lives, setLives] = useState(LIVES);
  const [target, setTarget] = useState<Pos>(new Map());
  const [board, setBoard] = useState<Pos>(new Map());
  const [tool, setTool] = useState("P");
  const [left, setLeft] = useState(0);
  const [used] = useState(() => new Set<string>());
  const [best, setBest] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- rekor tarayıcıda (localStorage), sunucuda yok
    setBest(Number(localStorage.getItem(BEST_KEY) ?? 0));
  }, []);

  // Gösterme süresi: bitiş anına göre geri say, bitince taşlar kaybolur
  useEffect(() => {
    if (phase !== "show") return;
    const end = Date.now() + LEVELS[level].sec * 1000;
    const t = setInterval(() => {
      const l = end - Date.now();
      if (l <= 0) {
        setLeft(0);
        setPhase("recall");
      } else setLeft(l);
    }, 100);
    return () => clearInterval(t);
  }, [phase, level]);

  function startRound(lv: number) {
    const pos = positionFor(lv, placements, used);
    used.add(build(pos));
    setLevel(lv);
    setTarget(pos);
    setBoard(new Map());
    setShowAnswer(false);
    setLeft(LEVELS[lv].sec * 1000);
    setPhase("show");
  }
  function newGame() {
    setLives(LIVES);
    startRound(0);
  }

  function click(sq: string) {
    if (phase !== "recall") return;
    const next = new Map(board);
    if (tool === "x" || next.get(sq) === tool) next.delete(sq);
    else next.set(sq, tool);
    setBoard(next);
  }

  // Sonuç: doğru yerdeki taşlar, yanlış konanlar, unutulanlar
  const squares = new Set([...target.keys(), ...board.keys()]);
  let correct = 0;
  const styles: Record<string, CSSProperties> = {};
  for (const s of squares) {
    const t = target.get(s), b = board.get(s);
    if (t && t === b) { correct++; styles[s] = OK_STYLE; }
    else if (b) styles[s] = BAD_STYLE;
    else if (t) styles[s] = MISSING_STYLE;
  }
  const perfect = correct === target.size && board.size === target.size;

  function check() {
    if (perfect) {
      const reached = level + 1;
      if (reached > best) { setBest(reached); localStorage.setItem(BEST_KEY, String(reached)); }
      setPhase("result");
    } else {
      const l = lives - 1;
      setLives(l);
      setPhase(l <= 0 ? "over" : "result");
    }
  }

  const cfg = LEVELS[level];
  const lastLevel = level === LEVELS.length - 1;
  const fen =
    phase === "show" ? build(target)
    : phase === "recall" ? build(board)
    : showAnswer ? build(target) : build(board);
  const btn = "rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:bg-zinc-800";
  const primary = "rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white transition hover:brightness-110";

  return (
    <div className="flex flex-col gap-6 lg:flex-row">
      <div className="relative w-full max-w-[560px]">
        <LearnBoard
          fen={`${fen} w - - 0 1`}
          onSquareClick={click}
          squareStyles={phase === "result" || phase === "over" ? (showAnswer ? {} : styles) : undefined}
        />
        {phase === "intro" && (
          <div className="absolute inset-0 grid place-items-center rounded-lg bg-black/50 p-6 text-center text-white">
            <div>
              <p className="text-4xl">🧠</p>
              <p className="mt-2 text-xl font-bold">Hafıza Oyunu</p>
              <p className="mt-1 text-sm opacity-90">Pozisyonu ezberle, sonra taşları yerine koy. {LIVES} canın var.</p>
              <button onClick={newGame} className={`${primary} mt-4`}>Başla</button>
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-4 lg:max-w-sm">
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl border border-zinc-200 bg-white p-3 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <p className="text-xs text-zinc-500">Seviye</p>
            <p className="text-2xl font-bold text-brand">{phase === "intro" ? "–" : level + 1}</p>
          </div>
          <div className="rounded-xl border border-zinc-200 bg-white p-3 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <p className="text-xs text-zinc-500">Can</p>
            <p className="text-2xl" aria-label={`${lives} can`}>{"❤️".repeat(Math.max(0, lives))}{"🤍".repeat(LIVES - Math.max(0, lives))}</p>
          </div>
          <div className="rounded-xl border border-zinc-200 bg-white p-3 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <p className="text-xs text-zinc-500">Rekorun</p>
            <p className="text-2xl font-bold">{best}</p>
          </div>
        </div>

        {phase === "show" && (
          <div>
            <p className="text-sm font-medium">Ezberle! {cfg.pieces} taş · {Math.ceil(left / 1000)} sn</p>
            <div className="mt-2 h-2.5 rounded-full bg-zinc-200 dark:bg-zinc-800">
              <div className="h-full rounded-full bg-brand transition-[width] duration-100 ease-linear" style={{ width: `${(left / (cfg.sec * 1000)) * 100}%` }} />
            </div>
            <button onClick={() => { setLeft(0); setPhase("recall"); }} className={`${btn} mt-3 w-full`}>Hazırım, gizle</button>
          </div>
        )}

        {phase === "recall" && (
          <div>
            <p className="mb-1.5 text-sm font-medium">Taş seç, sonra kareye tıkla · {board.size}/{target.size} taş</p>
            <div className="grid grid-cols-6 gap-1.5">
              {PIECES.map((p) => (
                <button key={p} onClick={() => setTool(p)} aria-label={p} className={`rounded-lg border py-1 text-3xl leading-none ${tool === p ? "border-brand bg-brand/10" : "border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900"}`}>{GLYPH[p]}</button>
              ))}
            </div>
            <div className="mt-1.5 grid grid-cols-2 gap-1.5">
              <button onClick={() => setTool("x")} className={`${btn} ${tool === "x" ? "border-brand bg-brand/10" : ""}`}>🧽 Silgi</button>
              <button onClick={() => setBoard(new Map())} className={btn}>Tahtayı temizle</button>
            </div>
            <button onClick={check} disabled={board.size === 0} className={`${primary} mt-3 w-full disabled:opacity-50`}>Kontrol et</button>
          </div>
        )}

        {(phase === "result" || phase === "over") && (
          <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            {perfect ? (
              <p className="text-lg font-bold text-green-700 dark:text-green-400">{lastLevel ? "🏆 Bütün seviyeleri bitirdin!" : "✓ Kusursuz!"}</p>
            ) : (
              <p className="text-lg font-bold text-red-600 dark:text-red-400">{phase === "over" ? "Oyun bitti" : "Olmadı, bir can gitti"}</p>
            )}
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
              {correct}/{target.size} taş doğru yerde{board.size > correct ? ` · ${board.size - correct} yanlış` : ""}
              {phase === "over" && ` · ulaştığın seviye: ${level + 1}`}
            </p>
            {!perfect && (
              <p className="mt-2 text-xs text-zinc-500">
                <span className="mr-1 inline-block size-3 rounded-sm bg-green-500/60 align-middle" /> doğru
                <span className="mx-1 ml-3 inline-block size-3 rounded-sm bg-red-500/60 align-middle" /> yanlış taş
                <span className="mx-1 ml-3 inline-block size-3 rounded-sm align-middle shadow-[inset_0_0_0_2px_rgba(239,68,68,.8)]" /> unutulan
              </p>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              {!perfect && <button onClick={() => setShowAnswer((x) => !x)} className={btn}>{showAnswer ? "Benim dizilimim" : "Doğru pozisyonu göster"}</button>}
              {phase === "over" || (perfect && lastLevel) ? (
                <button onClick={newGame} className={primary}>Yeniden başla</button>
              ) : (
                <button onClick={() => startRound(perfect ? level + 1 : level)} className={primary}>{perfect ? "Sonraki seviye →" : "Tekrar dene"}</button>
              )}
            </div>
          </div>
        )}

        {phase !== "intro" && (
          <p className="text-xs text-zinc-500">Seviye {level + 1}: {cfg.pieces} taş, {cfg.sec} saniye. {LEVELS.length} seviye var.</p>
        )}
      </div>
    </div>
  );
}

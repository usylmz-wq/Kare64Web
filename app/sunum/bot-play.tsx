"use client";
// 23.8 Pozisyondan bota karşı oyna: anlatımdaki konumdan, zorluk ayarlı Stockfish (tarayıcıda) ile.
// - Zorluk 1-10: düşük seviyelerde motor çok sığ düşünür ve bazen rastgele hamle yapar
//   (Stockfish'in en zayıf ayarı bile yeni başlayan çocuk için çok güçlü)
// - Renk seç, geri al (kendi son hamlene kadar), baştan; oyun sonu: mat / pat / berabere
// Not: kayıt tutulmaz, sadece sınıfta gösterim ve alıştırma.

import { useEffect, useRef, useState } from "react";
import { Chess } from "chess.js";
import { ChessBoard, type BoardMove } from "@/components/chess-board";
import { createEngine } from "@/lib/engine-client";
import { isCapture, playMoveSound, thinkMs } from "@/lib/move-sound";

// elo: kabaca tahmin (öğrenciye fikir vermek için), skill: Stockfish Skill Level, random: rastgele hamle olasılığı
export const BOT_LEVELS = [
  { elo: 400, skill: 0, depth: 1, random: 0.5 },
  { elo: 600, skill: 0, depth: 1, random: 0.3 },
  { elo: 800, skill: 0, depth: 2, random: 0.15 },
  { elo: 1000, skill: 1, depth: 3, random: 0.05 },
  { elo: 1200, skill: 3, depth: 5, random: 0 },
  { elo: 1400, skill: 6, depth: 7, random: 0 },
  { elo: 1600, skill: 9, depth: 9, random: 0 },
  { elo: 1800, skill: 12, depth: 11, random: 0 },
  { elo: 2100, skill: 16, depth: 13, random: 0 },
  { elo: 2500, skill: 20, depth: 16, random: 0 },
];

type Ply = { fen: string; lastMove: string | null; san: string | null };
const btn = "rounded-xl border border-zinc-600 px-4 py-3 text-lg font-medium text-zinc-100 hover:bg-zinc-800 disabled:opacity-40";

// onPosition: 23.9 canlı yansıtma için tahtadaki konum (sunum ekranı öğrencilere gönderir)
export function BotPlay({ startFen, sizeClass, onExit, onPosition }: {
  startFen: string; sizeClass: string; onExit: () => void;
  onPosition?: (p: { fen: string; lastMove: string | null; orientation: "white" | "black" }) => void;
}) {
  const startTurn = new Chess(startFen).turn();
  const [color, setColor] = useState<"w" | "b">(startTurn); // öğrenci (sınıf) sırası gelen tarafla başlar
  const [level, setLevel] = useState(3);
  const [plies, setPlies] = useState<Ply[]>([{ fen: startFen, lastMove: null, san: null }]);

  const engine = useRef<ReturnType<typeof createEngine> | null>(null);
  const token = useRef(0); // geri al / baştan / renk değişince bekleyen bot hamlesini iptal etmek için
  useEffect(() => {
    engine.current = createEngine();
    return () => engine.current?.destroy();
  }, []);

  const current = plies[plies.length - 1];
  const chess = new Chess(current.fen);
  const over = chess.isGameOver();
  const botTurn = !over && chess.turn() !== color;

  useEffect(() => {
    onPosition?.({ fen: current.fen, lastMove: current.lastMove, orientation: color === "w" ? "white" : "black" });
  }, [onPosition, current.fen, current.lastMove, color]);

  // Sıra bottaysa hamle yap
  useEffect(() => {
    if (!botTurn || !engine.current) return;
    const my = ++token.current;
    const cfg = BOT_LEVELS[level - 1];
    const fen = current.fen;
    let cancelled = false;
    (async () => {
      const wait = new Promise((r) => setTimeout(r, thinkMs(500, 1100)));
      let move: string | null = null;
      const c = new Chess(fen);
      if (Math.random() < cfg.random) {
        const all = c.moves({ verbose: true });
        const m = all[Math.floor(Math.random() * all.length)];
        move = m.from + m.to + (m.promotion ?? "");
      } else {
        engine.current!.setSkill(cfg.skill);
        move = (await engine.current!.analyze(fen, { depth: cfg.depth })).best;
      }
      await wait;
      if (cancelled || my !== token.current || !move) return;
      const mv = c.move({ from: move.slice(0, 2), to: move.slice(2, 4), promotion: move[4] });
      playMoveSound(isCapture(fen, c.fen()));
      setPlies((p) => [...p, { fen: c.fen(), lastMove: move, san: mv.san }]);
    })();
    return () => {
      cancelled = true;
    };
  }, [botTurn, current.fen, level]);

  function onMove(m: BoardMove): boolean {
    if (botTurn || over) return false;
    const c = new Chess(current.fen);
    let mv;
    try {
      mv = c.move({ from: m.from, to: m.to, promotion: m.promotion ?? "q" });
    } catch {
      return false;
    }
    playMoveSound(isCapture(current.fen, c.fen()));
    setPlies([...plies, { fen: c.fen(), lastMove: mv.from + mv.to + (mv.promotion ?? ""), san: mv.san }]);
    return true;
  }

  function restart(newColor = color) {
    token.current++;
    engine.current?.stop();
    setColor(newColor);
    setPlies([{ fen: startFen, lastMove: null, san: null }]);
  }

  // Geri al: öğrencinin son hamlesinden önceki konuma (botun cevabı da geri alınır)
  function undo() {
    token.current++;
    engine.current?.stop();
    // Şimdiki konumdan önceki, sırası öğrencide olan en son konum (yoksa başlangıç)
    let n = plies.length - 2;
    while (n > 0 && new Chess(plies[n].fen).turn() !== color) n--;
    setPlies(plies.slice(0, Math.max(0, n) + 1));
  }

  const playerName = color === "w" ? "Beyaz" : "Siyah";
  const result = !over ? null
    : chess.isCheckmate() ? (chess.turn() === color ? { text: "Mat! Bot kazandı.", tone: "text-red-400" } : { text: "Mat! Kazandın 🎉", tone: "text-green-400" })
    : chess.isStalemate() ? { text: "Pat: berabere.", tone: "text-amber-300" }
    : chess.isInsufficientMaterial() ? { text: "Berabere: mat edecek taş kalmadı.", tone: "text-amber-300" }
    : chess.isThreefoldRepetition() ? { text: "Berabere: üç kez aynı konum.", tone: "text-amber-300" }
    : { text: "Berabere (50 hamle kuralı).", tone: "text-amber-300" };
  const sans = plies.slice(1).map((p) => p.san);
  const cfg = BOT_LEVELS[level - 1];

  return (
    <>
      <ChessBoard
        fen={current.fen}
        orientation={color === "w" ? "white" : "black"}
        onMove={over ? undefined : onMove}
        movableColor={color}
        lastMove={current.lastMove}
        showFlip={false}
        sizeClass={sizeClass}
      />
      <aside className="flex w-full flex-col gap-4 lg:w-80 lg:shrink-0">
        <p className="text-xs font-semibold uppercase tracking-wider text-sky-400">🤖 Bu pozisyondan bota karşı</p>
        <div className="rounded-xl bg-white/5 p-3">
          <label className="flex items-center justify-between text-sm text-zinc-300" htmlFor="bot-level">
            <span>Zorluk <b className="text-zinc-100">{level}</b>/10</span>
            <span className="text-zinc-400">≈ {cfg.elo} puan</span>
          </label>
          <input id="bot-level" type="range" min={1} max={10} value={level} onChange={(e) => setLevel(Number(e.target.value))} className="mt-2 w-full accent-sky-500" />
          <div className="mt-1 flex justify-between text-xs text-zinc-500"><span>Kolay</span><span>Usta</span></div>
        </div>
        <div className="grid grid-cols-2 gap-2" role="group" aria-label="Renk">
          {(["w", "b"] as const).map((c) => (
            <button key={c} onClick={() => c !== color && restart(c)} aria-pressed={c === color}
              className={`rounded-xl border px-3 py-2 font-medium ${c === color ? "border-sky-500 bg-sky-500/15 text-sky-200" : "border-zinc-700 text-zinc-300 hover:bg-zinc-800"}`}>
              {c === "w" ? "♔ Beyazla" : "♚ Siyahla"}
            </button>
          ))}
        </div>

        <p className={`text-2xl font-bold ${result?.tone ?? "text-zinc-100"}`} aria-live="polite">
          {result ? result.text : botTurn ? "🤖 Düşünüyor…" : `Sıra sende (${playerName})`}
          {!result && chess.inCheck() && <span className="ml-2 text-red-400">Şah!</span>}
        </p>
        {sans.length > 0 && (
          <p className="max-h-28 overflow-y-auto font-mono text-sm leading-relaxed text-zinc-400">
            {sans.map((s, i) => <span key={i} className={i === sans.length - 1 ? "text-zinc-100" : ""}>{s} </span>)}
          </p>
        )}

        <div className="grid grid-cols-2 gap-2">
          <button className={btn} onClick={undo} disabled={plies.length <= 1}>↶ Geri al</button>
          <button className={btn} onClick={() => restart()}>↺ Baştan</button>
          <button className={`${btn} col-span-2`} onClick={onExit}>✕ Anlatıma dön</button>
        </div>
      </aside>
    </>
  );
}

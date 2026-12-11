"use client";
// Mini oyunlar (13.2'de öğrenme yolu için yazıldı; 18.2'de müfredat bölümleri de kullanıyor):
// Kareyi bul · Taşın gidebileceği kareler · Hedef avı · En iyi hamle · Güvenli kare (20.3)
// onDone sonucu verir; proof: sunucunun yeniden doğrulayabilmesi için yapılanlar
//   (hedef avı: taşın hamleleri "a1a8" · gidebileceği kareler: "0:e4" = pozisyon:kare · güvenli kare: pozisyon başına "d4b4")

import { useMemo, useRef, useState, type CSSProperties } from "react";
import { Chess, type Square } from "chess.js";
import { ChessBoard, type BoardMove } from "@/components/chess-board";
import { BAD_STYLE, LearnBoard, MARK_STYLE, OK_STYLE, STAR_STYLE } from "@/components/learn-board";
import {
  FILES, acceptsMove, attackersAfter, keepTurn, legalTargets,
  type BestMoveData, type FindSquareData, type PieceMovesData, type ReachTargetData, type SafeSquareData,
} from "@/lib/learn/types";

export type GameResult = { mistakes: number; moves?: number; proof?: string[] };
type Done = (r: GameResult) => void;
const EMPTY = "8/8/8/8/8/8/8/8 w - - 0 1";

// ── Kareyi bul ──
export function FindSquare({ data, onDone, onMistake }: { data: FindSquareData; onDone: Done; onMistake: () => void }) {
  const files = data.files ?? FILES, ranks = data.ranks ?? "12345678";
  const pick = () => files[Math.floor(Math.random() * files.length)] + ranks[Math.floor(Math.random() * ranks.length)];
  const [target, setTarget] = useState(pick);
  const [round, setRound] = useState(1);
  const [flash, setFlash] = useState<Record<string, CSSProperties>>({});
  const mistakes = useRef(0);
  return (
    <div>
      <p className="mb-3 text-center text-3xl font-bold">{target} <span className="text-base font-normal text-zinc-500">({round}/{data.rounds})</span></p>
      <LearnBoard fen={EMPTY} showNotation={data.showCoords !== false} squareStyles={flash} onSquareClick={(sq) => {
        if (sq !== target) {
          mistakes.current++;
          onMistake();
          setFlash({ [sq]: BAD_STYLE });
          return;
        }
        setFlash({ [sq]: OK_STYLE });
        if (round >= data.rounds) return onDone({ mistakes: mistakes.current });
        setRound(round + 1);
        let n = pick();
        while (n === target && files.length * ranks.length > 1) n = pick();
        setTarget(n);
      }} />
    </div>
  );
}

// ── Taşın gidebileceği kareler ──
export function PieceMoves({ data, onDone, onMistake }: { data: PieceMovesData; onDone: Done; onMistake: () => void }) {
  const [i, setI] = useState(0);
  const [marked, setMarked] = useState<string[]>([]);
  const [reveal, setReveal] = useState(false);
  const mistakes = useRef(0);
  const proof = useRef<string[]>([]); // doğru bulunan kareler "pozisyon:kare"
  const pos = data.positions[i];
  const correct = useMemo(() => legalTargets(pos.fen, pos.square), [pos]);
  const styles: Record<string, CSSProperties> = { [pos.square]: { boxShadow: "inset 0 0 0 4px #2563eb" } };
  for (const s of marked) styles[s] = reveal ? (correct.includes(s) ? OK_STYLE : BAD_STYLE) : MARK_STYLE;
  if (reveal) for (const s of correct) if (!marked.includes(s)) styles[s] = { ...OK_STYLE, opacity: 0.6 };

  function check() {
    const wrong = marked.filter((s) => !correct.includes(s)).length + correct.filter((s) => !marked.includes(s)).length;
    if (wrong > 0) {
      mistakes.current++;
      onMistake();
    }
    setReveal(true);
    setTimeout(() => {
      setReveal(false);
      setMarked([]);
      if (wrong > 0) return; // aynı pozisyonu tekrar dene
      proof.current.push(...marked.map((s) => `${i}:${s}`));
      if (i + 1 >= data.positions.length) onDone({ mistakes: mistakes.current, proof: proof.current });
      else setI(i + 1);
    }, wrong ? 1600 : 700);
  }
  return (
    <div>
      <p className="mb-3 text-center text-sm">Taşın gidebileceği <b>bütün</b> karelere tıkla, sonra “Kontrol et”. ({i + 1}/{data.positions.length})</p>
      <LearnBoard fen={pos.fen} squareStyles={styles} onSquareClick={(sq) => !reveal && sq !== pos.square && setMarked((m) => (m.includes(sq) ? m.filter((x) => x !== sq) : [...m, sq]))} />
      <button onClick={check} disabled={reveal} className="mt-3 w-full max-w-[560px] rounded-lg bg-brand py-2.5 font-medium text-white transition hover:brightness-110 disabled:opacity-50">Kontrol et ({marked.length})</button>
    </div>
  );
}

// ── Hedef avı ──
export function ReachTarget({ data, onDone }: { data: ReachTargetData; onDone: Done }) {
  const color = data.fen.split(" ")[1] as "w" | "b";
  const [fen, setFen] = useState(data.fen);
  const [sq, setSq] = useState(data.square);
  const [left, setLeft] = useState(data.targets);
  const [moves, setMoves] = useState(0);
  const path = useRef<string[]>([]); // taşın hamleleri (sunucu doğrulaması için)
  const styles: Record<string, CSSProperties> = Object.fromEntries(left.map((t) => [t, STAR_STYLE]));
  styles[sq] = { boxShadow: "inset 0 0 0 4px #2563eb" };
  function go(from: string, to: string) {
    if (from !== sq || !legalTargets(fen, sq).includes(to)) return false;
    const c = new Chess(fen, { skipValidation: true });
    c.move({ from: from as Square, to: to as Square, promotion: "q" });
    const rest = left.filter((t) => t !== to);
    setFen(keepTurn(c.fen(), color));
    setSq(to);
    setLeft(rest);
    setMoves(moves + 1);
    path.current.push(from + to);
    if (rest.length === 0) setTimeout(() => onDone({ mistakes: 0, moves: moves + 1, proof: path.current }), 300);
    return true;
  }
  return (
    <div>
      <p className="mb-3 text-center text-sm">⭐ {data.targets.length - left.length}/{data.targets.length} · Hamle: <b>{moves}</b>{data.par ? ` · 3 yıldız için en fazla ${data.par}` : ""}</p>
      <LearnBoard fen={fen} squareStyles={styles} draggable onPieceDrop={go} onSquareClick={(to) => go(sq, to)} />
      <p className="mt-2 text-center text-xs text-zinc-500">Taşı sürükle ya da gideceği kareye tıkla.</p>
    </div>
  );
}

// ── En iyi hamle ──
export function BestMove({ data, onDone, onMistake }: { data: BestMoveData; onDone: Done; onMistake: () => void }) {
  const [i, setI] = useState(0);
  const [msg, setMsg] = useState<string | null>(null);
  const mistakes = useRef(0);
  const pos = data.positions[i];
  const turn = new Chess(pos.fen).turn();
  const prompt = pos.prompt ?? ({ mate: "Mat et!", check: "Şah çek!", capture: "Taşı al!", exact: "En iyi hamleyi bul!" } as const)[pos.accept];
  function onMove(m: BoardMove) {
    if (!acceptsMove(pos, m.from + m.to + (m.promotion ?? ""))) {
      mistakes.current++;
      onMistake();
      setMsg("Olmadı, tekrar dene!");
      return false;
    }
    setMsg("Doğru! ✓");
    setTimeout(() => {
      setMsg(null);
      if (i + 1 >= data.positions.length) onDone({ mistakes: mistakes.current });
      else setI(i + 1);
    }, 600);
    return true;
  }
  return (
    <div>
      <p className="mb-3 text-center text-lg font-semibold">{prompt} <span className="text-sm font-normal text-zinc-500">({i + 1}/{data.positions.length})</span></p>
      <ChessBoard key={i} fen={pos.fen} orientation={turn === "w" ? "white" : "black"} onMove={onMove} movableColor={turn} showFlip={false} />
      <p className="mt-2 min-h-6 text-center text-sm font-medium" aria-live="polite">{msg}</p>
    </div>
  );
}


// ── 20.3 Güvenli kare: taşı rakibin saldırmadığı bir kareye götür ──
export function SafeSquare({ data, onDone, onMistake }: { data: SafeSquareData; onDone: Done; onMistake: () => void }) {
  const [i, setI] = useState(0);
  const [flash, setFlash] = useState<{ fen?: string; styles: Record<string, CSSProperties>; msg?: string }>({ styles: {} });
  const mistakes = useRef(0);
  const proof = useRef<string[]>([]);
  const busy = useRef(false);
  const pos = data.positions[i];
  const targets = useMemo(() => legalTargets(pos.fen, pos.square), [pos]);

  const styles: Record<string, CSSProperties> = { [pos.square]: { boxShadow: "inset 0 0 0 4px #2563eb" } };
  for (const t of targets) styles[t] = { background: "radial-gradient(circle, rgba(37,99,235,.3) 0 16%, transparent 18%)" };
  Object.assign(styles, flash.styles);

  function click(sq: string) {
    if (busy.current || !targets.includes(sq)) return;
    busy.current = true;
    const attackers = attackersAfter(pos.fen, pos.square, sq);
    const c = new Chess(pos.fen, { skipValidation: true });
    c.move({ from: pos.square as Square, to: sq as Square, promotion: "q" });
    if (attackers.length) {
      // Tehlikeli: taşı oraya koy, saldıranları göster, sonra geri al
      mistakes.current++;
      onMistake();
      setFlash({ fen: c.fen(), styles: { [sq]: BAD_STYLE, ...Object.fromEntries(attackers.map((a) => [a, { boxShadow: "inset 0 0 0 4px #dc2626" }])) }, msg: "Orası tehlikeli! Kırmızı çerçeveli taş saldırıyor." });
      setTimeout(() => {
        setFlash({ styles: {} });
        busy.current = false;
      }, 1600);
      return;
    }
    proof.current.push(pos.square + sq);
    setFlash({ fen: c.fen(), styles: { [sq]: OK_STYLE }, msg: "Güvende! 👍" });
    setTimeout(() => {
      setFlash({ styles: {} });
      busy.current = false;
      if (i + 1 >= data.positions.length) onDone({ mistakes: mistakes.current, proof: proof.current });
      else setI(i + 1);
    }, 900);
  }

  return (
    <div>
      <p className="mb-3 text-center text-sm">
        Mavi çerçeveli taşı <b>hiçbir rakip taşın saldırmadığı</b> bir kareye götür. {data.positions.length > 1 && `(${i + 1}/${data.positions.length})`}
      </p>
      <LearnBoard fen={flash.fen ?? pos.fen} squareStyles={styles} onSquareClick={click} />
      <p className={`mt-2 min-h-6 text-center text-sm font-medium ${flash.msg?.startsWith("Güvende") ? "text-green-700 dark:text-green-400" : "text-red-600 dark:text-red-400"}`} aria-live="polite">{flash.msg}</p>
    </div>
  );
}

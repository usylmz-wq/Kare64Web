"use client";
// 14.2 Tahta düzenleyici: taş seç → kareye tıkla (aynı taş tekrar tıklanırsa kaldırılır). Çıktı: FEN.

import { useMemo, useState } from "react";
import Link from "next/link";
import { validateFen } from "chess.js";
import { LearnBoard } from "@/components/learn-board";

const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR";
const PIECES = ["K", "Q", "R", "B", "N", "P", "k", "q", "r", "b", "n", "p"];
const GLYPH: Record<string, string> = { K: "♔", Q: "♕", R: "♖", B: "♗", N: "♘", P: "♙", k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟" };

function parse(placement: string) {
  const map = new Map<string, string>();
  placement.split("/").forEach((row, r) => {
    let f = 0;
    for (const ch of row) {
      if (/\d/.test(ch)) f += Number(ch);
      else map.set("abcdefgh"[f++] + (8 - r), ch);
    }
  });
  return map;
}
function build(map: Map<string, string>) {
  return Array.from({ length: 8 }, (_, r) => {
    let s = "", empty = 0;
    for (let f = 0; f < 8; f++) {
      const p = map.get("abcdefgh"[f] + (8 - r));
      if (p) { if (empty) s += empty; empty = 0; s += p; } else empty++;
    }
    return s + (empty || "");
  }).join("/");
}

// onUse verilirse (müfredat adım editörü) bağlantılar yerine "Bu pozisyonu kullan" düğmesi çıkar
// lenient: şahsız / tek taşlı pozisyona izin ver (18.2 mini oyunlar: hedef avı, gidebileceği kareler)
export function BoardEditor({ initialFen, canMakePuzzle, onUse, lenient }: { initialFen?: string; canMakePuzzle?: boolean; onUse?: (fen: string) => void; lenient?: boolean }) {
  const [board, setBoard] = useState(() => parse((initialFen ?? START).split(" ")[0]));
  const [tool, setTool] = useState<string>("P");
  const [turn, setTurn] = useState<"w" | "b">((initialFen?.split(" ")[1] as "w" | "b") ?? "w");
  const [castle, setCastle] = useState(initialFen?.split(" ")[2] ?? "KQkq");

  const placement = build(board);
  // Rok hakkı sadece şah ve kale yerindeyse geçerli
  const castling = useMemo(() => {
    const ok = (c: string) => ({ K: board.get("e1") === "K" && board.get("h1") === "R", Q: board.get("e1") === "K" && board.get("a1") === "R", k: board.get("e8") === "k" && board.get("h8") === "r", q: board.get("e8") === "k" && board.get("a8") === "r" })[c as "K"];
    return [...castle].filter(ok).join("") || "-";
  }, [castle, board]);
  const fen = `${placement} ${turn} ${castling} - 0 1`;
  const check = lenient ? (board.size > 0 ? { ok: true as const } : { ok: false as const, error: "Tahtaya en az bir taş koy." }) : validateFen(fen);

  function click(sq: string) {
    const next = new Map(board);
    if (tool === "x" || next.get(sq) === tool) next.delete(sq);
    else next.set(sq, tool);
    setBoard(next);
  }
  const btn = "rounded-lg border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900";

  return (
    <div className="flex flex-col gap-6 lg:flex-row">
      <LearnBoard fen={`${placement} w - - 0 1`} onSquareClick={click} />
      <div className="flex flex-1 flex-col gap-4 lg:max-w-sm">
        <div>
          <p className="mb-1.5 text-sm font-medium">Taş seç, sonra kareye tıkla</p>
          <div className="grid grid-cols-6 gap-1.5">
            {PIECES.map((p) => (
              <button key={p} onClick={() => setTool(p)} aria-label={p} className={`rounded-lg border py-1 text-3xl leading-none ${tool === p ? "border-zinc-900 bg-zinc-100 dark:border-zinc-100 dark:bg-zinc-800" : "border-zinc-200 dark:border-zinc-800"}`}>{GLYPH[p]}</button>
            ))}
          </div>
          <button onClick={() => setTool("x")} className={`${btn} mt-1.5 w-full ${tool === "x" ? "bg-zinc-100 dark:bg-zinc-800" : ""}`}>🧽 Silgi</button>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <select value={turn} onChange={(e) => setTurn(e.target.value as "w" | "b")} className="rounded-lg border border-zinc-300 bg-white px-2 py-1.5 dark:border-zinc-700 dark:bg-zinc-900" aria-label="Sıra">
            <option value="w">Beyaz oynar</option><option value="b">Siyah oynar</option>
          </select>
          {["K", "Q", "k", "q"].map((c) => (
            <label key={c} className="flex items-center gap-1">
              <input type="checkbox" checked={castle.includes(c)} onChange={(e) => setCastle(e.target.checked ? castle + c : castle.replace(c, ""))} />
              {{ K: "B O-O", Q: "B O-O-O", k: "S O-O", q: "S O-O-O" }[c]}
            </label>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <button className={btn} onClick={() => setBoard(parse(START))}>Başlangıç dizilişi</button>
          <button className={btn} onClick={() => setBoard(new Map())}>Temizle</button>
        </div>
        <div>
          <p className="text-sm font-medium">FEN</p>
          <input readOnly value={fen} onFocus={(e) => e.currentTarget.select()} className="mt-1 w-full rounded-lg border border-zinc-300 bg-zinc-50 px-3 py-2 font-mono text-xs dark:border-zinc-700 dark:bg-zinc-900" />
          {!check.ok && <p className="mt-1 text-sm text-red-600">Geçersiz pozisyon: {check.error}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          {check.ok && onUse ? (
            <button type="button" onClick={() => onUse(fen)} className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white transition hover:brightness-110">Bu pozisyonu kullan →</button>
          ) : check.ok ? (
            <>
              <Link href={`/analiz?fen=${encodeURIComponent(fen)}`} className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white transition hover:brightness-110">Analiz et</Link>
              {canMakePuzzle && <Link href={`/bulmacalar/yeni?fen=${encodeURIComponent(fen)}`} className={btn}>Bu pozisyondan bulmaca yap</Link>}
              {canMakePuzzle && <Link href={`/sunum?fen=${encodeURIComponent(fen)}`} className={btn}>📺 Sınıfta göster</Link>}
            </>
          ) : <span className="text-sm text-zinc-500">Analiz için iki şah ve geçerli bir pozisyon gerekli.</span>}
        </div>
      </div>
    </div>
  );
}

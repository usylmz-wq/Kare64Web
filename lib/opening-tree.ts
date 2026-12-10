// lib/opening-tree.ts — 16.6 Açılış hamle ağacı (veritabanı yok → hem tarayıcıda hem sunucuda kullanılır)
// Ağaç ayrıca saklanmaz: varyantlar (başlangıçtan UCI hamle dizileri) üst üste konunca ağaç çıkar.
//   e4 e5 Nf3 Nc6 Bb5   ┐
//   e4 e5 Nf3 Nc6 Bc4   ┼─ e4 → e5 → Nf3 → Nc6 → {Bb5, Bc4}
//   e4 c5 Nf3           ┘        └→ c5 → Nf3

import { Chess } from "chess.js";
import { playUci } from "./puzzle-logic";

export const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

export const startsWith = (line: string[], prefix: string[]) => prefix.length <= line.length && prefix.every((m, i) => line[i] === m);

// Bu konumdan (path) sonra ağaçta hangi hamleler var? count = o daldan geçen varyant sayısı
export function childrenOf(lines: string[][], path: string[]) {
  const map = new Map<string, number>();
  for (const l of lines) if (l.length > path.length && startsWith(l, path)) map.set(l[path.length], (map.get(l[path.length]) ?? 0) + 1);
  return [...map.entries()].map(([move, count]) => ({ move, count }));
}

// Hamle dizisini oyna → son konum ve SAN listesi; geçersiz hamlede null
export function playLine(moves: string[]) {
  const c = new Chess(START_FEN);
  const san: string[] = [];
  for (const m of moves) {
    const r = playUci(c, m);
    if (!r) return null;
    san.push(r.san);
  }
  return { fen: c.fen(), san };
}

// "1. e4 e5 2. Nf3" biçimi
export function formatSan(san: string[]) {
  return san.map((s, i) => (i % 2 === 0 ? `${i / 2 + 1}. ${s}` : s)).join(" ");
}

// Konumdaki bir UCI hamlesinin SAN adı (ağaç düğmeleri için)
export function sanOf(fen: string, uci: string) {
  const c = new Chess(fen);
  return playUci(c, uci)?.san ?? uci;
}

// lib/learn/types.ts — Öğrenme yolu ortak kuralları (tarayıcı + sunucu, veritabanı yok)

import { Chess, type Square } from "chess.js";

export const LevelType = {
  FIND_SQUARE: "FIND_SQUARE", // "e4 karesine tıkla" — tur sayısı kadar
  PIECE_MOVES: "PIECE_MOVES", // taşın gidebileceği bütün kareleri işaretle
  REACH_TARGET: "REACH_TARGET", // tek taşla bütün hedefleri (⭐) topla, en az hamlede
  BEST_MOVE: "BEST_MOVE", // pozisyon(lar)da doğru hamleyi yap (al / şah çek / mat et / tam hamle)
  SAFE_SQUARE: "SAFE_SQUARE", // 20.3 taşı rakibin saldırmadığı bir kareye götür
} as const;
export type LevelType = (typeof LevelType)[keyof typeof LevelType];

export const STAGES = ["", "Isınma", "Gelişme", "Ustalık", "Şampiyon"];

export type FindSquareData = { rounds: number; files?: string; ranks?: string; showCoords?: boolean };
export type PieceMovesData = { positions: { fen: string; square: string }[] };
export type ReachTargetData = { fen: string; square: string; targets: string[]; par?: number };
export type Accept = "exact" | "check" | "mate" | "capture";
export type BestMoveData = { positions: { fen: string; accept: Accept; moves?: string[]; prompt?: string }[] };
export type SafeSquareData = { positions: { fen: string; square: string }[] };
export type LevelData = FindSquareData | PieceMovesData | ReachTargetData | BestMoveData | SafeSquareData;

export const FILES = "abcdefgh";

// Rakip hiç oynamaz: hamleden sonra sırayı tekrar oyuncuya ver (FEN'deki renk alanı)
export function keepTurn(fen: string, color: "w" | "b") {
  const p = fen.split(" ");
  p[1] = color;
  p[3] = "-"; // geçerken alma yok
  return p.join(" ");
}

export function legalTargets(fen: string, square: string) {
  try {
    return new Chess(fen, { skipValidation: true }).moves({ square: square as Square, verbose: true }).map((m) => m.to as string);
  } catch {
    return [];
  }
}

// 20.3 Güvenli kare: taş from → to gidince rakip taşlardan biri o kareye saldırıyor mu?
// (taş aldıysa alınan taş tahtadan kalkar; saldıranlar hamleden sonraki pozisyonda bakılır)
export function attackersAfter(fen: string, from: string, to: string): string[] {
  const c = new Chess(fen, { skipValidation: true });
  const piece = c.get(from as Square);
  if (!piece) return [];
  c.move({ from: from as Square, to: to as Square, promotion: "q" });
  return c.attackers(to as Square, piece.color === "w" ? "b" : "w");
}
export function safeSquares(fen: string, square: string) {
  return legalTargets(fen, square).filter((to) => attackersAfter(fen, square, to).length === 0);
}

// Hedef avı: tek taşla bütün hedefleri toplamak için en az hamle (genişlik öncelikli arama)
export function reachPar(d: ReachTargetData): number | null {
  const color = d.fen.split(" ")[1] as "w" | "b";
  const all = (1 << d.targets.length) - 1;
  const start = { fen: d.fen, sq: d.square, mask: 0, dist: 0 };
  const seen = new Set<string>([`${d.square}:0`]);
  const queue = [start];
  while (queue.length) {
    const cur = queue.shift()!;
    if (cur.mask === all) return cur.dist;
    if (cur.dist > 30) break;
    for (const m of new Chess(cur.fen, { skipValidation: true }).moves({ square: cur.sq as Square, verbose: true })) {
      const ti = d.targets.indexOf(m.to);
      const mask = ti >= 0 ? cur.mask | (1 << ti) : cur.mask;
      const key = `${m.to}:${mask}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const c = new Chess(cur.fen, { skipValidation: true });
      c.move({ from: m.from, to: m.to, promotion: "q" });
      queue.push({ fen: keepTurn(c.fen(), color), sq: m.to, mask, dist: cur.dist + 1 });
    }
  }
  return null;
}

// En iyi hamle: bu hamle kabul mü?
export function acceptsMove(pos: BestMoveData["positions"][number], uci: string) {
  const c = new Chess(pos.fen);
  let m;
  try {
    m = c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] ?? "q" });
  } catch {
    return false;
  }
  if (pos.moves?.length) return pos.moves.some((x) => x.slice(0, 4) === uci.slice(0, 4));
  if (pos.accept === "mate") return c.isCheckmate();
  if (pos.accept === "check") return c.inCheck();
  if (pos.accept === "capture") return !!m.captured;
  return false;
}

// Yıldız: hatasız (ve hedef avında par'da) 3, en fazla 1 hata 2, bitirdiyse 1
export function starsFor(type: string, r: { mistakes: number; moves?: number; par?: number | null }) {
  if (type === LevelType.REACH_TARGET && r.par) {
    const extra = (r.moves ?? 0) - r.par;
    return extra <= 0 ? 3 : extra <= 2 ? 2 : 1;
  }
  return r.mistakes === 0 ? 3 : r.mistakes <= 1 ? 2 : 1;
}

// Sırası OLMAYAN taraf şah altındaysa pozisyon kurallara aykırıdır (chess.js bunu kontrol etmez, Stockfish reddeder)
export function illegalCheck(fen: string) {
  const p = fen.split(" ");
  p[1] = p[1] === "w" ? "b" : "w";
  p[3] = "-";
  try {
    return new Chess(p.join(" "), { skipValidation: true }).inCheck();
  } catch {
    return false;
  }
}

// Seviye verisini doğrula (eğitmen eklerken ve seed'de)
export function validateLevel(type: string, data: unknown): string | null {
  try {
    if (type === LevelType.FIND_SQUARE) {
      const d = data as FindSquareData;
      return Number.isInteger(d.rounds) && d.rounds >= 1 && d.rounds <= 40 ? null : "Tur sayısı 1-40 olmalı.";
    }
    if (type === LevelType.PIECE_MOVES) {
      const d = data as PieceMovesData;
      if (!d.positions?.length) return "En az bir pozisyon gerekli.";
      for (const p of d.positions) if (legalTargets(p.fen, p.square).length === 0) return `${p.square} karesindeki taşın hamlesi yok.`;
      return null;
    }
    if (type === LevelType.REACH_TARGET) {
      const d = data as ReachTargetData;
      if (!d.targets?.length) return "En az bir hedef gerekli.";
      return reachPar(d) === null ? "Hedeflere ulaşılamıyor." : null;
    }
    if (type === LevelType.SAFE_SQUARE) {
      const d = data as SafeSquareData;
      if (!d.positions?.length) return "En az bir pozisyon gerekli.";
      for (const [i, p] of d.positions.entries()) {
        const all = legalTargets(p.fen, p.square);
        if (all.length === 0) return `${i + 1}. pozisyonda ${p.square} karesindeki taşın hamlesi yok.`;
        const safe = safeSquares(p.fen, p.square).length;
        if (safe === 0) return `${i + 1}. pozisyonda güvenli kare yok: rakip taşlardan birini kaldır.`;
        if (safe === all.length) return `${i + 1}. pozisyonda bütün kareler güvenli: tehdit eden bir rakip taş ekle.`;
      }
      return null;
    }
    if (type === LevelType.BEST_MOVE) {
      const d = data as BestMoveData;
      if (!d.positions?.length) return "En az bir pozisyon gerekli.";
      for (const [i, p] of d.positions.entries()) {
        if (illegalCheck(p.fen)) return `${i + 1}. pozisyon kurallara aykırı: sırası olmayan şah tehdit altında.`;
        const c = new Chess(p.fen);
        if (!c.moves({ verbose: true }).some((m) => acceptsMove(p, m.from + m.to + (m.promotion ?? "")))) return `${i + 1}. pozisyonda doğru hamle yok.`;
      }
      return null;
    }
    return "Bilinmeyen seviye türü.";
  } catch {
    return "Seviye verisi geçersiz (FEN?).";
  }
}

// 18.2 Müfredat oyun bölümü bitti mi? Öğrencinin yaptıklarını (proof) baştan kontrol et (sunucu)
//   REACH_TARGET: taşın hamleleri ["a1a8", "a8h8"] → hepsi kurallı ve bütün hedefler toplanmış olmalı
//   PIECE_MOVES : "pozisyon:kare" → her pozisyonda işaretlenenler tam olarak gidebileceği kareler olmalı
//   FIND_SQUARE : rastgele ve basit → kontrol yok
//   SAFE_SQUARE : her pozisyon için bir hamle ["d4b4", …] → taş doğru, hamle kurallı ve kare güvenli olmalı
export function verifyGame(type: string, data: LevelData, proof: string[]): boolean {
  try {
    if (type === LevelType.FIND_SQUARE) return true;
    if (type === LevelType.REACH_TARGET) {
      const d = data as ReachTargetData;
      const color = d.fen.split(" ")[1] as "w" | "b";
      let fen = d.fen, sq = d.square;
      const left = new Set(d.targets);
      for (const m of proof.slice(0, 200)) {
        const from = m.slice(0, 2), to = m.slice(2, 4);
        if (from !== sq || !legalTargets(fen, sq).includes(to)) return false;
        const c = new Chess(fen, { skipValidation: true });
        c.move({ from: from as Square, to: to as Square, promotion: "q" });
        fen = keepTurn(c.fen(), color);
        sq = to;
        left.delete(to);
      }
      return left.size === 0;
    }
    if (type === LevelType.SAFE_SQUARE) {
      const d = data as SafeSquareData;
      return proof.length === d.positions.length && d.positions.every((p, i) => proof[i].slice(0, 2) === p.square && safeSquares(p.fen, p.square).includes(proof[i].slice(2, 4)));
    }
    if (type === LevelType.PIECE_MOVES) {
      const d = data as PieceMovesData;
      return d.positions.every((p, i) => {
        const marked = new Set(proof.filter((x) => x.startsWith(`${i}:`)).map((x) => x.slice(String(i).length + 1)));
        const correct = legalTargets(p.fen, p.square);
        return marked.size === correct.length && correct.every((s) => marked.has(s));
      });
    }
    return false;
  } catch {
    return false;
  }
}

// lib/puzzle-logic.ts
// Bulmaca kuralları — hem tarayıcıda (anlık geri bildirim) hem sunucuda (doğrulama) kullanılır.
//
// Hamleler UCI biçiminde ("e2e4", "e7e8q"), boşlukla ayrılmış.
// Lichess bulmacalarında moves[0] RAKİBİN hamlesidir (otomatik oynanır), çözücü moves[1]'den başlar.
// Kulübün kendi bulmacalarında (source !== "lichess") çözücü doğrudan moves[0]'dan başlar.

import { Chess } from "chess.js";

export type PuzzleData = { fen: string; moves: string; source: string | null };

export const parseMoves = (s: string) => s.trim().split(/\s+/).filter(Boolean);
export const opponentFirst = (source: string | null) => source === "lichess";

export function uci(move: { from: string; to: string; promotion?: string }) {
  return move.from + move.to + (move.promotion ?? "");
}

// UCI hamlesini uygula; geçersizse null
export function playUci(chess: Chess, u: string) {
  try {
    return chess.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
  } catch {
    return null;
  }
}

// Çözücünün başlayacağı konum
export function startPosition(p: PuzzleData) {
  const chess = new Chess(p.fen);
  const moves = parseMoves(p.moves);
  let index = 0;
  let lastMove: string | null = null;
  if (opponentFirst(p.source) && moves.length > 0) {
    playUci(chess, moves[0]);
    lastMove = moves[0];
    index = 1;
  }
  return { fen: chess.fen(), index, lastMove, solverColor: chess.turn() as "w" | "b" };
}

// Oynanan hamle doğru mu? Beklenen hamle ya da (alternatif) mat yapan hamle kabul edilir.
export function isAcceptable(fen: string, expected: string, played: string) {
  if (played === expected) return true;
  // Terfi: tahta otomatik vezir yapar; beklenen başka taşa terfiyse kare eşleşmesi yeter
  if (expected.length === 5 && played.slice(0, 4) === expected.slice(0, 4)) return true;
  const chess = new Chess(fen);
  return !!playUci(chess, played) && chess.isCheckmate();
}

// Sunucu doğrulaması: çözücünün hamle dizisini baştan oynat. Hepsi doğru ve çözüm bitti mi?
export function verifySolution(p: PuzzleData, played: string[]): boolean {
  const moves = parseMoves(p.moves);
  const start = startPosition(p);
  const chess = new Chess(start.fen);
  let i = start.index;
  for (const m of played) {
    if (i >= moves.length) return false;
    if (!isAcceptable(chess.fen(), moves[i], m)) return false;
    if (!playUci(chess, m)) return false;
    if (chess.isCheckmate()) return true; // mat = çözüldü (alternatif mat dahil)
    i++;
    if (i < moves.length) {
      if (!playUci(chess, moves[i])) return false; // rakibin cevabı
      i++;
    }
  }
  return i >= moves.length;
}

// Bulmaca oluştururken: FEN geçerli mi, hamleler sırayla yasal mı, çözücü hamlesiyle bitiyor mu?
export function validatePuzzle(fen: string, movesStr: string, source: string | null): string | null {
  let chess: Chess;
  try {
    chess = new Chess(fen);
  } catch {
    return "FEN geçersiz.";
  }
  // Sırası olmayan taraf şah altındaysa pozisyon kurallara aykırı
  const p = fen.trim().split(/\s+/);
  try {
    if (new Chess([p[0], p[1] === "w" ? "b" : "w", p[2] ?? "-", "-", "0", "1"].join(" ")).inCheck()) return "Pozisyon kurallara aykırı: sırası olmayan şah tehdit altında.";
  } catch { /* ters çevrilmiş FEN geçersizse aşağıdaki kontroller yakalar */ }
  const moves = parseMoves(movesStr);
  if (moves.length === 0) return "En az bir hamle gerekli.";
  if (moves.length > 30) return "Çözüm en fazla 30 hamle olabilir.";
  for (const m of moves) {
    if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(m) || !playUci(chess, m)) return `Geçersiz hamle: ${m}`;
  }
  const solverMoves = opponentFirst(source) ? moves.length - 1 : moves.length;
  if (solverMoves % 2 === 0) return "Çözüm, çözücünün hamlesiyle bitmeli.";
  return null;
}

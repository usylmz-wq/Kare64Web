// lib/live/engine.ts
// Canlı oyun kuralları (saf fonksiyonlar, veritabanı yok). Sunucu otoritedir (CLAUDE.md kural 7).
//
// Saat modeli: lastMoveAt = sırası gelen oyuncunun saatinin işlemeye başladığı an.
// lastMoveAt null ise saat henüz başlamadı (beyaz ilk hamlesini yapınca başlar).

import { Chess } from "chess.js";
import { GameResult, GameStatus, Termination } from "../constants";

export const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

export type GameRow = {
  id: string;
  whiteId: string;
  blackId: string;
  initialSec: number;
  incrementSec: number;
  rated: boolean;
  status: string;
  result: string | null;
  termination: string | null;
  moves: string; // UCI, boşlukla
  fen: string;
  whiteTimeMs: number;
  blackTimeMs: number;
  lastMoveAt: Date | null;
  drawOfferBy: string | null;
  whiteRatingChange: number | null;
  blackRatingChange: number | null;
  createdAt: Date;
  startedAt: Date | null;
};

export const movesOf = (g: Pick<GameRow, "moves">) => g.moves.split(" ").filter(Boolean);

// Tüm hamlelerden oyunu yeniden kur (üçlü tekrar tespiti için geçmiş gerekir)
export function rebuild(g: Pick<GameRow, "moves">) {
  const chess = new Chess(START_FEN);
  for (const m of movesOf(g)) chess.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] });
  return chess;
}

export const colorOf = (g: Pick<GameRow, "whiteId" | "blackId">, userId: string) =>
  g.whiteId === userId ? "w" : g.blackId === userId ? "b" : null;

// Şu anki gerçek kalan süreler (sırası gelenin saati işliyor)
// initialSec = 0 → saatsiz oyun (17.6 simultane): süre işlemez, kimse süreden kaybetmez
export const isUntimed = (g: Pick<GameRow, "initialSec">) => g.initialSec === 0;

export function clocksAt(g: GameRow, now: number) {
  let white = g.whiteTimeMs;
  let black = g.blackTimeMs;
  if (g.status === GameStatus.ACTIVE && g.lastMoveAt && !isUntimed(g)) {
    const elapsed = now - g.lastMoveAt.getTime();
    const turn = movesOf(g).length % 2 === 0 ? "w" : "b";
    if (turn === "w") white -= elapsed;
    else black -= elapsed;
  }
  return { white: Math.max(0, white), black: Math.max(0, black) };
}

export type Outcome = { result: string; termination: string } | null;

export function outcomeOf(chess: Chess): Outcome {
  if (chess.isCheckmate()) {
    return { result: chess.turn() === "w" ? GameResult.BLACK_WIN : GameResult.WHITE_WIN, termination: Termination.CHECKMATE };
  }
  if (chess.isStalemate()) return { result: GameResult.DRAW, termination: Termination.STALEMATE };
  if (chess.isThreefoldRepetition()) return { result: GameResult.DRAW, termination: Termination.THREEFOLD_REPETITION };
  if (chess.isInsufficientMaterial()) return { result: GameResult.DRAW, termination: Termination.INSUFFICIENT_MATERIAL };
  if (chess.isDrawByFiftyMoves()) return { result: GameResult.DRAW, termination: Termination.FIFTY_MOVE_RULE };
  return null;
}

// Süresi biten taraf kaybeder — ama rakibin mat edecek materyali yoksa berabere (FIDE kuralı)
export function timeoutOutcome(chess: Chess, flagged: "w" | "b"): { result: string; termination: string } {
  const winner = flagged === "w" ? "b" : "w";
  const pieces = chess.board().flat().filter((p) => p && p.color === winner && p.type !== "k");
  const canMate = pieces.some((p) => p!.type !== "b" && p!.type !== "n") || pieces.length >= 2;
  if (!canMate) return { result: GameResult.DRAW, termination: Termination.TIMEOUT };
  return { result: winner === "w" ? GameResult.WHITE_WIN : GameResult.BLACK_WIN, termination: Termination.TIMEOUT };
}

export type MoveResult =
  | { ok: false; error: string }
  | {
      ok: true;
      update: { moves: string; fen: string; whiteTimeMs: number; blackTimeMs: number; lastMoveAt: Date; drawOfferBy: null; startedAt?: Date };
      outcome: Outcome;
      san: string;
    };

// Hamle uygula: sıra, yasallık, saat (artış dahil), oyun sonu
export function applyMove(g: GameRow, userId: string, uci: string, now: number): MoveResult {
  if (g.status !== GameStatus.ACTIVE) return { ok: false, error: "Oyun devam etmiyor." };
  const color = colorOf(g, userId);
  const chess = rebuild(g);
  if (!color || chess.turn() !== color) return { ok: false, error: "Sıra sende değil." };
  if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci)) return { ok: false, error: "Geçersiz hamle." };

  const clocks = clocksAt(g, now);
  const left = color === "w" ? clocks.white : clocks.black;
  if (g.lastMoveAt && left <= 0 && !isUntimed(g)) return { ok: false, error: "Süren doldu." };

  let move;
  try {
    move = chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] ?? "q" });
  } catch {
    return { ok: false, error: "Kural dışı hamle." };
  }
  const played = move.from + move.to + (move.promotion ?? "");
  const inc = isUntimed(g) ? 0 : g.incrementSec * 1000;
  // Saat ilk hamleden sonra başlar: ilk hamlede süre düşülmez
  const whiteTimeMs = color === "w" ? (g.lastMoveAt ? clocks.white + inc : g.whiteTimeMs) : clocks.white;
  const blackTimeMs = color === "b" ? clocks.black + inc : clocks.black;

  return {
    ok: true,
    san: move.san,
    outcome: outcomeOf(chess),
    update: {
      moves: (g.moves ? g.moves + " " : "") + played,
      fen: chess.fen(),
      whiteTimeMs: Math.round(whiteTimeMs),
      blackTimeMs: Math.round(blackTimeMs),
      lastMoveAt: new Date(now),
      drawOfferBy: null,
      ...(g.startedAt ? {} : { startedAt: new Date(now) }),
    },
  };
}

// PGN (oyun geçmişi ve indirme için)
export function buildPgn(g: GameRow, names: { white: string; black: string }, result: string | null) {
  const chess = rebuild(g);
  const res = result === GameResult.WHITE_WIN ? "1-0" : result === GameResult.BLACK_WIN ? "0-1" : result === GameResult.DRAW ? "1/2-1/2" : "*";
  const d = g.createdAt;
  chess.setHeader("Event", "Kare64 kulüp oyunu");
  chess.setHeader("Site", "Kare64");
  chess.setHeader("Date", `${d.getUTCFullYear()}.${String(d.getUTCMonth() + 1).padStart(2, "0")}.${String(d.getUTCDate()).padStart(2, "0")}`);
  chess.setHeader("White", names.white);
  chess.setHeader("Black", names.black);
  chess.setHeader("Result", res);
  chess.setHeader("TimeControl", `${g.initialSec}+${g.incrementSec}`);
  return chess.pgn(); // chess.js hamle metninin sonuna Result başlığını ekler
}

export const resultScore = (result: string): 1 | 0.5 | 0 =>
  result === GameResult.WHITE_WIN ? 1 : result === GameResult.BLACK_WIN ? 0 : 0.5;

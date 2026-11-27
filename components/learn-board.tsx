"use client";
// Öğrenme yolu mini oyunları için sade tahta: kare tıklama, koordinat gizleme, özel kare boyama.
import type { CSSProperties } from "react";
import { Chessboard } from "react-chessboard";

export function LearnBoard({
  fen, onSquareClick, onPieceDrop, squareStyles, showNotation = true, draggable = false,
}: {
  fen: string;
  onSquareClick?: (square: string) => void;
  onPieceDrop?: (from: string, to: string) => boolean;
  squareStyles?: Record<string, CSSProperties>;
  showNotation?: boolean;
  draggable?: boolean;
}) {
  return (
    <div className="w-full max-w-[560px]">
      <Chessboard
        options={{
          position: fen,
          showNotation,
          allowDragging: draggable,
          squareStyles,
          onSquareClick: ({ square }) => onSquareClick?.(square),
          onPieceDrop: ({ sourceSquare, targetSquare }) => !!targetSquare && !!onPieceDrop?.(sourceSquare, targetSquare),
          boardStyle: { borderRadius: "8px", overflow: "hidden" },
          darkSquareStyle: { backgroundColor: "#b58863" },
          lightSquareStyle: { backgroundColor: "#f0d9b5" },
        }}
      />
    </div>
  );
}

export const STAR_STYLE: CSSProperties = { background: "radial-gradient(circle, #facc15 0 28%, transparent 30%)" };
export const MARK_STYLE: CSSProperties = { background: "radial-gradient(circle, rgba(37,99,235,.65) 0 22%, transparent 24%)" };
export const OK_STYLE: CSSProperties = { backgroundColor: "rgba(34,197,94,.55)" };
export const BAD_STYLE: CSSProperties = { backgroundColor: "rgba(239,68,68,.55)" };

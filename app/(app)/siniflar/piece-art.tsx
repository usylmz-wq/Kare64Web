"use client";

// Sınıf kartı kapağındaki büyük taş: tahtadaki taş çizimleri (react-chessboard, MIT) — yazı tipine bağlı değil
import { defaultPieces } from "react-chessboard";

const KEYS = ["wN", "wR", "wB", "wQ", "wK", "wP"];

export function PieceArt({ index, className }: { index: number; className?: string }) {
  const render = defaultPieces[KEYS[Math.abs(index) % KEYS.length]];
  return <span aria-hidden className={className}>{render?.({ svgStyle: { width: "100%", height: "100%" } })}</span>;
}

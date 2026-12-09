"use client";
// 7.1 Genel satranç tahtası (bulmaca, bulmaca editörü ve canlı oyunda kullanılır).
// - Sürükle-bırak + tıkla-tıkla (mobil için) hamle
// - Hamlenin yasal olup olmadığına chess.js karar verir; kabul edip etmeyeceğine üst bileşen (onMove)
// - Tahta çevirme, son hamle ve seçili kare vurgusu

import { useMemo, useState, type CSSProperties } from "react";
import { Chessboard } from "react-chessboard";
import { Chess, type Square } from "chess.js";

export type BoardMove = { from: string; to: string; promotion?: string };

type Props = {
  fen: string;
  orientation?: "white" | "black";
  /** Hamle denendiğinde çağrılır; true dönerse hamle kabul edilmiş sayılır */
  onMove?: (move: BoardMove) => boolean;
  /** Sadece bu renk oynayabilir (ör. bulmacada çözücünün rengi, canlı oyunda oyuncunun rengi) */
  movableColor?: "w" | "b" | null;
  lastMove?: string | null; // UCI
  highlight?: Record<string, CSSProperties>;
  showFlip?: boolean;
  id?: string;
  /** Oklar (ör. motorun en iyi hamlesi): ["e2e4"] */
  arrows?: string[];
  /** Dış kutunun genişlik sınıfı (sunum modunda büyük tahta için) */
  sizeClass?: string;
};

const LAST = { backgroundColor: "rgba(250, 204, 21, 0.45)" };
const SELECTED = { backgroundColor: "rgba(59, 130, 246, 0.45)" };
const TARGET = { background: "radial-gradient(circle, rgba(0,0,0,.25) 22%, transparent 24%)" };

export function ChessBoard({ fen, orientation = "white", onMove, movableColor = null, lastMove, highlight, showFlip = true, id, arrows, sizeClass = "w-full max-w-[560px]" }: Props) {
  const [flipped, setFlipped] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const chess = useMemo(() => new Chess(fen), [fen]);
  const turn = chess.turn();
  const canMove = !!onMove && (movableColor === null || movableColor === turn);
  const boardOrientation = flipped ? (orientation === "white" ? "black" : "white") : orientation;

  const targets = useMemo(
    () => (selected ? chess.moves({ square: selected as Square, verbose: true }).map((m) => m.to) : []),
    [chess, selected],
  );

  function tryMove(from: string, to: string) {
    if (!canMove) return false;
    const piece = chess.get(from as Square);
    // Piyon son sıraya giderse otomatik vezir
    const promotion = piece?.type === "p" && (to[1] === "8" || to[1] === "1") ? "q" : undefined;
    const legal = chess.moves({ square: from as Square, verbose: true }).some((m) => m.to === to);
    if (!legal) return false;
    setSelected(null);
    return onMove!({ from, to, promotion });
  }

  const squareStyles: Record<string, CSSProperties> = {};
  if (lastMove) {
    squareStyles[lastMove.slice(0, 2)] = LAST;
    squareStyles[lastMove.slice(2, 4)] = LAST;
  }
  for (const t of targets) squareStyles[t] = TARGET;
  if (selected) squareStyles[selected] = SELECTED;
  Object.assign(squareStyles, highlight);

  return (
    <div className={sizeClass}>
      <Chessboard
        options={{
          id,
          position: fen,
          boardOrientation,
          allowDragging: canMove,
          squareStyles,
          arrows: arrows?.map((a) => ({ startSquare: a.slice(0, 2), endSquare: a.slice(2, 4), color: "rgba(21,128,61,.75)" })),
          canDragPiece: ({ piece }) => canMove && piece.pieceType[0] === turn,
          onPieceDrop: ({ sourceSquare, targetSquare }) => !!targetSquare && tryMove(sourceSquare, targetSquare),
          onSquareClick: ({ square, piece }) => {
            if (selected && (targets as string[]).includes(square)) {
              tryMove(selected, square);
              return;
            }
            setSelected(canMove && piece && piece.pieceType[0] === turn ? square : null);
          },
          boardStyle: { borderRadius: "8px", overflow: "hidden" },
          darkSquareStyle: { backgroundColor: "#b58863" },
          lightSquareStyle: { backgroundColor: "#f0d9b5" },
        }}
      />
      {showFlip && (
        <button
          type="button"
          onClick={() => setFlipped((f) => !f)}
          className="mt-2 rounded-lg border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
        >
          ⇅ Tahtayı çevir
        </button>
      )}
    </div>
  );
}

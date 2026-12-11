// lib/opening-chapter.ts — 19.1 Açılış bölümü: açıklamalı PGN ↔ (UCI hamleler + açıklamalar)
// Saf fonksiyonlar (veritabanı yok): sunucu kaydederken, tarayıcı oynatırken kullanır.

import { Chess } from "chess.js";

export const MAX_CHAPTER_PLIES = 300;
const MAX_COMMENT = 1000;
const START = new Chess().fen();

export type ChapterData = { moves: string[]; comments: string[] }; // comments.length === moves.length + 1

// PGN'yi oku: ana hat hamleleri (yan varyantlar atlanır) ve {yorumlar}.
// comments[0] = ilk hamleden önceki giriş, comments[k] = k. yarım hamleden sonraki açıklama.
export function parseChapterPgn(pgn: string): { ok: true; data: ChapterData } | { ok: false; error: string } {
  const chess = new Chess();
  try {
    chess.loadPgn(pgn.trim());
  } catch {
    return { ok: false, error: "PGN okunamadı. Hamleleri ve {yorumları} kontrol et." };
  }
  const history = chess.history({ verbose: true });
  if (history.length === 0) return { ok: false, error: "PGN'de hamle yok." };
  if (history[0].before !== START) return { ok: false, error: "Bölüm başlangıç pozisyonundan başlamalı (FEN etiketi desteklenmiyor)." };
  if (history.length > MAX_CHAPTER_PLIES) return { ok: false, error: `En fazla ${MAX_CHAPTER_PLIES} yarım hamle olabilir.` };

  // Yorumlar pozisyona (FEN) göre gelir → hamle sırasına çevir
  const byFen = new Map(chess.getComments().map((c) => [c.fen, c.comment]));
  const fens = [START, ...history.map((m) => m.after)];
  const comments = fens.map((f) => (byFen.get(f) ?? "").replace(/\s+/g, " ").trim().slice(0, MAX_COMMENT));
  return { ok: true, data: { moves: history.map((m) => m.lan), comments } };
}

// Kayıttan geri PGN üret (düzenleme kutusuna koymak için)
export function chapterToPgn(moves: string[], comments: string[]): string {
  const chess = new Chess();
  const parts: string[] = [];
  const c = (i: number) => (comments[i] ? `{${comments[i].replace(/[{}]/g, "")}}` : "");
  if (c(0)) parts.push(c(0));
  moves.forEach((uci, i) => {
    const m = chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
    const num = Math.floor(i / 2) + 1;
    if (i % 2 === 0) parts.push(`${num}.`);
    else if (comments[i]) parts.push(`${num}...`); // beyazın hamlesinden sonra yorum varsa siyahın hamlesi "5..." ile başlar
    parts.push(m.san);
    if (c(i + 1)) parts.push(c(i + 1));
  });
  return parts.join(" ");
}

export function parseComments(json: string, plies: number): string[] {
  try {
    const a = JSON.parse(json);
    if (Array.isArray(a)) return Array.from({ length: plies + 1 }, (_, i) => (typeof a[i] === "string" ? a[i] : ""));
  } catch {
    /* bozuk kayıt → boş */
  }
  return Array(plies + 1).fill("");
}

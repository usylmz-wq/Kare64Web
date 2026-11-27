// lib/tournament/pairing.ts
// Faz 9 eşlendirme ve puan tablosu — saf fonksiyonlar (veritabanı yok, test edilebilir).

import { PairingResult } from "../constants";

export type Pair = { white: string; black: string | null }; // black = null → BAY

// ── 9.2 Herkes herkesle (Berger / çember yöntemi) ──
// Oyuncular seed sırasıyla verilir. Tek sayıysa "bay" eklenir. Tur sayısı = n − 1 (n çift).
export function roundRobinRounds(playerIds: string[]): Pair[][] {
  const list: (string | null)[] = [...playerIds];
  if (list.length % 2 === 1) list.push(null);
  const n = list.length;
  const rounds: Pair[][] = [];
  let arr = [...list];
  for (let r = 0; r < n - 1; r++) {
    const pairs: Pair[] = [];
    for (let i = 0; i < n / 2; i++) {
      let a = arr[i], b = arr[n - 1 - i];
      // Renk dengesi: sabit oyuncu (ilk) her tur renk değiştirir, diğerleri masa sırasına göre
      if ((i === 0 && r % 2 === 1) || (i > 0 && i % 2 === 1)) [a, b] = [b, a];
      if (a === null) pairs.push({ white: b!, black: null });
      else if (b === null) pairs.push({ white: a, black: null });
      else pairs.push({ white: a, black: b });
    }
    rounds.push(pairs.sort((x, y) => Number(x.black === null) - Number(y.black === null))); // bay en sona
    arr = [arr[0], arr[n - 1], ...arr.slice(1, n - 1)]; // ilki sabit, diğerleri döner
  }
  return rounds;
}

// ── 9.3 Basit İsviçre ───────────────────────────
export type SwissPlayer = {
  id: string;
  score: number;
  rating: number;
  opponents: Set<string>;
  colorDiff: number; // beyaz sayısı − siyah sayısı
  lastColor: "w" | "b" | null;
  hadBye: boolean;
};

export function swissPairing(players: SwissPlayer[]): Pair[] {
  // Sıralama: puan, sonra rating
  const sorted = [...players].sort((a, b) => b.score - a.score || b.rating - a.rating || a.id.localeCompare(b.id));
  const pairs: Pair[] = [];
  let pool = sorted;

  // Tek sayıda oyuncu: en alttaki, daha önce bay geçmemiş oyuncu bay alır
  if (pool.length % 2 === 1) {
    const byeIdx = [...pool].reverse().findIndex((p) => !p.hadBye);
    const idx = byeIdx === -1 ? pool.length - 1 : pool.length - 1 - byeIdx;
    pairs.push({ white: pool[idx].id, black: null });
    pool = pool.filter((_, i) => i !== idx);
  }

  // Geri izlemeli eşleme: sıradaki oyuncuyu, daha önce oynamadığı en yakın oyuncuyla eşle
  let steps = 0; // büyük turnuvalarda arama patlamasın: sınır aşılırsa tekrar eşleşmeye izin verilir
  const solve = (rest: SwissPlayer[], allowRematch: boolean): [SwissPlayer, SwissPlayer][] | null => {
    if (rest.length === 0) return [];
    if (!allowRematch && ++steps > 50_000) return null;
    const [p, ...others] = rest;
    for (let i = 0; i < others.length; i++) {
      const q = others[i];
      if (!allowRematch && p.opponents.has(q.id)) continue;
      const sub = solve(others.filter((_, j) => j !== i), allowRematch);
      if (sub) return [[p, q], ...sub];
    }
    return null;
  };
  const matched = solve(pool, false) ?? solve(pool, true) ?? [];

  for (const [p, q] of matched) {
    // Renk: beyazı daha az oynamış olan beyaz alır; eşitse son rengin tersi
    let pWhite: boolean;
    if (p.colorDiff !== q.colorDiff) pWhite = p.colorDiff < q.colorDiff;
    else if (p.lastColor !== q.lastColor) pWhite = p.lastColor !== "w";
    else pWhite = true;
    pairs.push(pWhite ? { white: p.id, black: q.id } : { white: q.id, black: p.id });
  }
  return pairs.sort((a, b) => Number(a.black === null) - Number(b.black === null));
}

// ── 9.6 Puan tablosu ────────────────────────────
export type PairingRecord = { whiteId: string; blackId: string | null; result: string | null };

// Bir eşleşmeden beyaz ve siyahın aldığı puan
export function points(result: string | null): [number, number] | null {
  switch (result) {
    case PairingResult.WHITE_WIN: return [1, 0];
    case PairingResult.BLACK_WIN: return [0, 1];
    case PairingResult.DRAW: return [0.5, 0.5];
    case PairingResult.BYE: return [1, 0];
    case PairingResult.WHITE_FORFEIT: return [0, 1]; // beyaz gelmedi
    case PairingResult.BLACK_FORFEIT: return [1, 0]; // siyah gelmedi
    default: return null;
  }
}

export type Standing = { id: string; score: number; buchholz: number; sb: number; played: number };

export function standings(playerIds: string[], records: PairingRecord[]): Standing[] {
  const score = new Map(playerIds.map((id) => [id, 0]));
  for (const r of records) {
    const p = points(r.result);
    if (!p) continue;
    score.set(r.whiteId, (score.get(r.whiteId) ?? 0) + p[0]);
    if (r.blackId) score.set(r.blackId, (score.get(r.blackId) ?? 0) + p[1]);
  }
  return playerIds
    .map((id) => {
      let buchholz = 0, sb = 0, played = 0;
      for (const r of records) {
        const p = points(r.result);
        if (!p || !r.blackId) { if (p && r.whiteId === id) played++; continue; }
        const me = r.whiteId === id ? 0 : r.blackId === id ? 1 : -1;
        if (me === -1) continue;
        played++;
        const opp = me === 0 ? r.blackId : r.whiteId;
        const oppScore = score.get(opp) ?? 0;
        // Hükmen (gelmeme) maçlarında rakip puanı Buchholz'a eklenmez
        const forfeit = r.result === PairingResult.WHITE_FORFEIT || r.result === PairingResult.BLACK_FORFEIT;
        if (!forfeit) buchholz += oppScore;
        sb += p[me] * oppScore; // galibiyet: rakip puanı, beraberlik: yarısı
      }
      return { id, score: score.get(id) ?? 0, buchholz, sb, played };
    })
    .sort((a, b) => b.score - a.score || b.buchholz - a.buchholz || b.sb - a.sb);
}

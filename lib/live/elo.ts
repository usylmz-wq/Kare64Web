// lib/live/elo.ts — 8.8 ELO puan hesabı
// Beklenen skor: E = 1 / (1 + 10^((Rb - Ra) / 400)) · Yeni puan: R + K * (S - E)

export const K_FACTOR = 32;

export function expected(ra: number, rb: number) {
  return 1 / (1 + Math.pow(10, (rb - ra) / 400));
}

// score: beyaz için 1 (kazandı), 0.5 (berabere), 0 (kaybetti)
export function eloChanges(white: number, black: number, score: 1 | 0.5 | 0, k = K_FACTOR) {
  const w = Math.round(k * (score - expected(white, black)));
  const b = Math.round(k * (1 - score - expected(black, white)));
  return { white: w, black: b };
}

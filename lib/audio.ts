// lib/audio.ts — 19.4 / 20.2 Eğitmen ses kaydının ortak kontrolleri (açılış bölümü ve müfredat bölümü)

import { AUDIO_EXT, MAX_FILE_BYTES, isAudioContent } from "./storage";

// marks: k. pozisyonun kayıttaki başlangıç zamanı (ms)
export function parseMarks(json: string): number[] {
  try {
    const a = JSON.parse(json);
    return Array.isArray(a) && a.every((x) => Number.isInteger(x) && x >= 0) ? a : [];
  } catch {
    return [];
  }
}

// Yüklenen kaydı ve hamle zamanlarını kontrol et. plies: hamle sayısı, minMarks: en az kaç pozisyon (hamlesiz anlatım için 1)
export async function checkAudioUpload(
  file: File,
  marksJson: string,
  plies: number,
  minMarks: number,
): Promise<{ error: string } | { ext: string; data: Buffer; marks: number[] }> {
  if (!file || file.size === 0) return { error: "Kayıt boş." };
  if (file.size > MAX_FILE_BYTES) return { error: "Kayıt en fazla 8 MB olabilir (yaklaşık 30 dakika)." };
  const ext = (file.name.match(/\.[a-z0-9]+$/i)?.[0] ?? "").toLowerCase();
  if (!AUDIO_EXT.includes(ext)) return { error: "Desteklenmeyen ses biçimi." };
  const data = Buffer.from(await file.arrayBuffer());
  if (!isAudioContent(ext, data)) return { error: "Dosya bir ses kaydı değil." };
  const marks = parseMarks(marksJson);
  if (marks.length < minMarks || marks.length > plies + 1 || marks[0] !== 0 || marks.some((m, i) => i > 0 && m < marks[i - 1])) {
    return { error: minMarks > 1 ? "Hamle zamanları geçersiz. En az bir hamle ilerleterek kaydet." : "Hamle zamanları geçersiz." };
  }
  return { ext, data, marks };
}

// Oynatıcıya giden bilgi: kayıt varsa adres + zamanlar
export function audioFor(kind: "acilis-ses" | "ders-ses", id: string, audioName: string | null, marksJson: string) {
  const marks = parseMarks(marksJson);
  return audioName && marks.length > 0 ? { src: `/dosya/${kind}/${id}?v=${marks.at(-1)}-${marks.length}`, marks } : null;
}

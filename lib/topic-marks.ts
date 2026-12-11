// lib/topic-marks.ts — 23.3 Müfredat konusu işaretleri (istemci ve sunucuda ortak; veritabanına dokunmaz)
// ✅ işlenen konu · ⭐ en son işlenen konu (işlenmiştir de: ✅⭐) · 📌 ödev olarak verilen · 🗓️ programda (henüz işlenmedi)
export type TopicMark = "done" | "last" | "planned" | null;

export function markIcons(mark: TopicMark, homework: boolean) {
  const icons = mark === "done" ? "✅" : mark === "last" ? "✅⭐" : mark === "planned" ? "🗓️" : "";
  return icons + (homework ? "📌" : "");
}

export const MARK_LEGEND: [string, string][] = [
  ["✅", "işlenen konu"],
  ["⭐", "en son işlenen konu"],
  ["📌", "ödev olarak verilen konu"],
  ["🗓️", "programda, henüz işlenmedi"],
];

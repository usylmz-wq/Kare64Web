// lib/brand.ts — 17.1 Arayüz ana rengi (kulübün rengi). AppShell bunu CSS değişkeni --brand olarak koyar;
// Tailwind'de bg-brand / text-brand / bg-brand/10 ... olarak kullanılır (app/globals.css).

export const DEFAULT_BRAND = "#059669"; // zümrüt yeşili
const OLD_DEFAULT = "#1f2937"; // Club.primaryColor varsayılanı (koyu gri) → canlı görünmüyor, yeşil kullan

// Üzerine beyaz yazı yazılacak; çok açık renkler (sarı, beyaz…) okunmaz → varsayılana dön
export function brandColor(color: string | null | undefined) {
  if (!color || !/^#[0-9a-f]{6}$/i.test(color) || color.toLowerCase() === OLD_DEFAULT) return DEFAULT_BRAND;
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16) / 255);
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lum > 0.6 ? DEFAULT_BRAND : color;
}

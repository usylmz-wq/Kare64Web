// lib/themes.ts — Tema listesi (tarayıcıda saklanır: localStorage "tema"). Renkler app/globals.css'te ([data-theme]).
// Sunucu ve istemci ortak kullanır; app/layout.tsx'teki betik sayfa çizilmeden temayı uygular.

export const THEMES = [
  { id: "gunduz", name: "Gündüz", sub: "Açık · varsayılan", dark: false, swatch: ["#ffffff", "#e4e4e7"] },
  { id: "keskin", name: "Keskin", sub: "Açık · yüksek kontrast", dark: false, swatch: ["#ffffff", "#18181b"] },
  { id: "arduvaz", name: "Arduvaz", sub: "Koyu · mavi-gri", dark: true, swatch: ["#0f172a", "#334155"] },
  { id: "gece", name: "Gece", sub: "Koyu · yüksek kontrast", dark: true, swatch: ["#000000", "#d4d4d8"] },
] as const;

export type ThemeId = (typeof THEMES)[number]["id"];
export const DEFAULT_THEME: ThemeId = "gunduz";
export const STORAGE_KEY = "tema";

// Eski kayıtlar (açık/koyu düğmesi): "koyu" → Arduvaz, "acik" → Gündüz
export function normalizeTheme(v: string | null): ThemeId {
  if (v === "koyu") return "arduvaz";
  return (THEMES.find((t) => t.id === v)?.id ?? DEFAULT_THEME) as ThemeId;
}

// <head> içinde çalışan küçük betik (React'ten önce): beyaz yanıp sönmeyi önler
export const THEME_SCRIPT = `try{var t=localStorage.getItem("${STORAGE_KEY}");if(t==="koyu")t="arduvaz";var d=${JSON.stringify(THEMES.filter((t) => t.dark).map((t) => t.id))};var ok=${JSON.stringify(THEMES.map((t) => t.id))};if(ok.indexOf(t)<0)t="${DEFAULT_THEME}";var e=document.documentElement;e.dataset.theme=t;if(d.indexOf(t)>=0)e.classList.add("dark")}catch(x){}`;

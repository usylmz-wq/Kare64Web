"use client";
// Tema seçici (Gündüz / Keskin / Arduvaz / Gece). Seçim bu tarayıcıda hatırlanır (localStorage "tema"), hesaba yazılmaz.
// compact: sadece simge (üst çubuk) · değilse "Tema: Gündüz" yazısı (tanıtım sayfası alt bilgisi)
import { useEffect, useRef, useState } from "react";
import { STORAGE_KEY, THEMES, normalizeTheme, type ThemeId } from "@/lib/themes";

function apply(id: ThemeId) {
  const el = document.documentElement;
  el.dataset.theme = id;
  el.classList.toggle("dark", THEMES.find((t) => t.id === id)!.dark);
  try {
    localStorage.setItem(STORAGE_KEY, id);
  } catch {
    /* gizli mod vb. */
  }
}

function Swatch({ colors }: { colors: readonly string[] }) {
  return (
    <span aria-hidden className="relative block size-5 shrink-0 overflow-hidden rounded border border-zinc-400" style={{ backgroundColor: colors[0] }}>
      <span className="absolute bottom-0 right-0 size-2.5 rounded-tl" style={{ backgroundColor: colors[1] }} />
    </span>
  );
}

export function ThemeToggle({ className = "", compact = false }: { className?: string; compact?: boolean }) {
  const [theme, setTheme] = useState<ThemeId>("gunduz");
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setTheme(normalizeTheme(document.documentElement.dataset.theme ?? null)); // eslint-disable-line react-hooks/set-state-in-effect -- ilk durumu sayfadan oku
  }, []);

  // Dışarı tıklayınca / Esc ile kapan
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);

  const current = THEMES.find((t) => t.id === theme)!;
  function choose(id: ThemeId) {
    apply(id);
    setTheme(id);
    setOpen(false);
  }

  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen(!open)} aria-haspopup="menu" aria-expanded={open} aria-label="Tema seç" title="Tema" className={className}>
        {compact ? <Swatch colors={current.swatch} /> : <>Tema: {current.name}</>}
      </button>
      {open && (
        <div role="menu" className={`absolute z-50 w-60 rounded-xl border border-zinc-200 bg-white p-1.5 shadow-lg dark:border-zinc-800 dark:bg-zinc-900 ${compact ? "right-0 top-full mt-2" : "bottom-full left-0 mb-2"}`}>
          {THEMES.map((t) => (
            <button
              key={t.id}
              type="button"
              role="menuitemradio"
              aria-checked={t.id === theme}
              onClick={() => choose(t.id)}
              className={`flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left hover:bg-zinc-100 dark:hover:bg-zinc-800 ${t.id === theme ? "bg-zinc-100 dark:bg-zinc-800" : ""}`}
            >
              <span className="w-3 text-sm text-brand">{t.id === theme ? "✓" : ""}</span>
              <Swatch colors={t.swatch} />
              <span>
                <span className="block text-sm font-medium">{t.name}</span>
                <span className="block text-xs text-zinc-500">{t.sub}</span>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

"use client";
// Açık / koyu tema düğmesi. Varsayılan açık; seçim bu tarayıcıda hatırlanır (localStorage "tema").
import { useEffect, useState } from "react";

// compact: sadece simge (üst çubuk için, 18.4)
export function ThemeToggle({ className = "", compact = false }: { className?: string; compact?: boolean }) {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark")); // eslint-disable-line react-hooks/set-state-in-effect -- ilk durumu sayfadan oku
  }, []);

  function toggle() {
    const next = !dark;
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("tema", next ? "koyu" : "acik");
    } catch {
      /* gizli mod vb. */
    }
    setDark(next);
  }

  return (
    <button type="button" onClick={toggle} aria-label={dark ? "Açık temaya geç" : "Koyu temaya geç"} title={dark ? "Açık tema" : "Koyu tema"} className={className}>
      <span aria-hidden>{dark ? "☀️" : "🌙"}</span>{compact ? null : <> {dark ? "Açık tema" : "Koyu tema"}</>}
    </button>
  );
}

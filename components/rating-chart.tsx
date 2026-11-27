"use client";
// 10.3 Puan grafiği: tek seri çizgi (lejant yok, başlık adlandırır), üzerine gelince ipucu.
// Renk: metin rengi (currentColor) → açık/koyu temada okunur.

import { useState } from "react";

type Point = { rating: number; date: string; change: number };

export function RatingChart({ points, start }: { points: Point[]; start: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const data = [{ rating: start, date: "Başlangıç", change: 0 }, ...points];
  const W = 640, H = 220, P = { l: 44, r: 12, t: 14, b: 26 };
  const min = Math.min(...data.map((d) => d.rating));
  const max = Math.max(...data.map((d) => d.rating));
  const pad = Math.max(10, Math.round((max - min) * 0.15));
  const lo = Math.floor((min - pad) / 10) * 10, hi = Math.ceil((max + pad) / 10) * 10;
  const x = (i: number) => P.l + (data.length === 1 ? 0 : (i / (data.length - 1)) * (W - P.l - P.r));
  const y = (v: number) => P.t + (1 - (v - lo) / (hi - lo || 1)) * (H - P.t - P.b);
  const ticks = [lo, Math.round((lo + hi) / 2), hi];
  const path = data.map((d, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(d.rating).toFixed(1)}`).join(" ");
  const h = hover !== null ? data[hover] : null;

  return (
    <div className="relative text-zinc-900 dark:text-zinc-100">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full"
        role="img"
        aria-label={`Puan grafiği: ${start} → ${data.at(-1)!.rating}`}
        onMouseLeave={() => setHover(null)}
        onMouseMove={(e) => {
          const box = e.currentTarget.getBoundingClientRect();
          const px = ((e.clientX - box.left) / box.width) * W;
          let best = 0;
          data.forEach((_, i) => { if (Math.abs(x(i) - px) < Math.abs(x(best) - px)) best = i; });
          setHover(best);
        }}
      >
        {ticks.map((t) => (
          <g key={t}>
            <line x1={P.l} x2={W - P.r} y1={y(t)} y2={y(t)} className="stroke-zinc-200 dark:stroke-zinc-800" strokeWidth={1} />
            <text x={P.l - 8} y={y(t) + 4} textAnchor="end" className="fill-zinc-500 text-[11px]">{t}</text>
          </g>
        ))}
        <path d={path} fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        {/* Son nokta: doğrudan etiket */}
        <circle cx={x(data.length - 1)} cy={y(data.at(-1)!.rating)} r={4} fill="currentColor" className="stroke-white dark:stroke-zinc-950" strokeWidth={2} />
        {h && hover !== null && (
          <>
            <line x1={x(hover)} x2={x(hover)} y1={P.t} y2={H - P.b} className="stroke-zinc-400" strokeWidth={1} strokeDasharray="3 3" />
            <circle cx={x(hover)} cy={y(h.rating)} r={5} fill="currentColor" className="stroke-white dark:stroke-zinc-950" strokeWidth={2} />
          </>
        )}
      </svg>
      {h && hover !== null && (
        <div
          className="pointer-events-none absolute -translate-x-1/2 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs shadow-sm dark:border-zinc-700 dark:bg-zinc-900"
          style={{ left: `${(x(hover) / W) * 100}%`, top: 0 }}
        >
          <span className="font-semibold tabular-nums">{h.rating}</span>
          {hover > 0 && <span className={`ml-1 tabular-nums ${h.change >= 0 ? "text-green-700 dark:text-green-400" : "text-red-600 dark:text-red-400"}`}>({h.change >= 0 ? "+" : ""}{h.change})</span>}
          <span className="block text-zinc-500">{h.date}</span>
        </div>
      )}
    </div>
  );
}

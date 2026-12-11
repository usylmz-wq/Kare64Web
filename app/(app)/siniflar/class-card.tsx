import Link from "next/link";
import { PieceArt } from "./piece-art";

// 23.1 Eğitmenin "Sınıflarım" kartı: kapak (kendi çizimimiz: dama deseni + taş), ana müfredat rozeti,
// öğrenci ve müfredat kutuları, "Aç" düğmesi. Renk ve taş sınıf adından seçilir (her sınıf farklı ama sabit).
const PALETTES = [
  ["#0f172a", "#1e3a8a", "#60a5fa"],
  ["#1c1917", "#78350f", "#fbbf24"],
  ["#052e16", "#166534", "#4ade80"],
  ["#2e1065", "#6d28d9", "#c4b5fd"],
  ["#3f0d12", "#9f1239", "#fda4af"],
  ["#082f49", "#0e7490", "#67e8f9"],
];

function hash(s: string) {
  let h = 0;
  for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h;
}

export type ClassCardData = {
  id: string;
  name: string;
  level: string | null;
  isActive: boolean;
  students: number;
  capacity: number | null;
  courses: { title: string; isPrimary: boolean }[];
};

export function ClassCard({ g }: { g: ClassCardData }) {
  const h = hash(g.name);
  const [bg, mid, glow] = PALETTES[h % PALETTES.length];
  const primary = g.courses.find((c) => c.isPrimary) ?? g.courses[0];

  return (
    <article className={`group flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm transition hover:border-sky-500 hover:shadow-lg hover:shadow-sky-500/10 dark:border-zinc-800 dark:bg-zinc-900 ${g.isActive ? "" : "opacity-60"}`}>
      {/* Kapak */}
      <div className="relative h-40 overflow-hidden" style={{ background: `radial-gradient(circle at 70% 35%, ${glow}55, transparent 45%), linear-gradient(160deg, ${bg}, ${mid})` }}>
        <div
          aria-hidden
          className="absolute inset-x-0 bottom-0 h-24 origin-bottom opacity-40 [transform:perspective(300px)_rotateX(55deg)_scale(1.6)]"
          style={{ backgroundImage: "repeating-conic-gradient(#ffffff22 0 25%, transparent 0 50%)", backgroundSize: "28px 28px" }}
        />
        <PieceArt index={h >>> 3} className="absolute bottom-1 right-6 block size-28 overflow-hidden [&_svg]:size-full! drop-shadow-[0_0_18px_rgba(255,255,255,0.45)] transition group-hover:scale-105" />
        {primary && (
          <span className="absolute left-1/2 top-4 -translate-x-1/2 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-zinc-900 shadow">
            📖 {primary.title} Ana
          </span>
        )}
        {!g.isActive && <span className="absolute right-3 top-3 rounded-full bg-black/60 px-2 py-0.5 text-xs text-white">Pasif</span>}
      </div>

      {/* Gövde */}
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div>
          <h3 className="text-lg font-semibold">{g.name}</h3>
          <p className="text-sm text-zinc-500">🎓 {g.level ? `Seviye ${g.level}` : "Seviye belirtilmedi"}</p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="flex items-center gap-2 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 dark:border-zinc-700 dark:bg-zinc-800/60">
            <span className="text-sky-500">👥</span>
            <span className="leading-tight">
              <b className="block tabular-nums">{g.students}{g.capacity !== null ? ` / ${g.capacity}` : ""}</b>
              <span className="text-xs text-zinc-500">Öğrenci</span>
            </span>
          </div>
          <div className="flex items-center gap-2 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 dark:border-zinc-700 dark:bg-zinc-800/60">
            <span className="text-green-500">📖</span>
            <span className="min-w-0 leading-tight">
              <b className="block truncate">{g.courses.length ? `${g.courses.length} müfredat` : "Yok"}</b>
              <span className="text-xs text-zinc-500">{g.courses.length ? "atandı" : "müfredat atanmadı"}</span>
            </span>
          </div>
        </div>
        <Link href={`/siniflar/${g.id}`} className="mt-auto flex items-center justify-center gap-2 rounded-lg bg-green-600 py-2.5 text-sm font-semibold text-white transition hover:bg-green-700">
          Aç <span aria-hidden>→</span>
        </Link>
      </div>
    </article>
  );
}

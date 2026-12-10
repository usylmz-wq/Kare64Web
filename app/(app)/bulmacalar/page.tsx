import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { getViewer } from "@/lib/auth";
import { Role } from "@/lib/constants";
import { prisma } from "@/lib/tenant-db";
import { popularThemes, puzzleStats, themeLabel } from "@/lib/puzzles";
import { Field, Loading, PageTitle, Section, inputClass, primaryButtonClass, secondaryButtonClass } from "../ui";

export const metadata: Metadata = { title: "Bulmacalar — Kare64" };

export default function PuzzlesPage() {
  return (
    <div className="mx-auto max-w-4xl">
      <Suspense fallback={<Loading />}>
        <Puzzles />
      </Suspense>
    </div>
  );
}

async function Puzzles() {
  const v = await getViewer();
  const isStaff = v.role === Role.ADMIN || v.role === Role.COACH;
  const [themes, stats, poolCount, clubPuzzles] = await Promise.all([
    popularThemes(v.clubId),
    puzzleStats(v.clubId, v.userId),
    prisma.puzzle.count({ where: { OR: [{ clubId: v.clubId }, { clubId: null }] } }),
    isStaff
      ? prisma.puzzle.findMany({
          where: { clubId: v.clubId }, // sadece bu kulübün kendi bulmacaları
          select: { id: true, rating: true, createdBy: { select: { name: true } }, themes: { select: { theme: true } } },
          orderBy: { createdAt: "desc" },
          take: 30,
        })
      : [],
  ]);

  return (
    <>
      <PageTitle
        title="Bulmacalar"
        sub={`${poolCount} bulmaca`}
        action={
          <div className="flex flex-wrap gap-2">
            <Link href="/bulmacalar/gunun" className={secondaryButtonClass}>🧩 Günün bulmacası</Link>
            <Link href="/bulmacalar/yaris" className={secondaryButtonClass}>⚡ Yarış</Link>
            <Link href="/bulmacalar/duello" className={secondaryButtonClass}>⚔️ Düello</Link>
            <Link href="/bulmacalar/hafiza" className={secondaryButtonClass}>🧠 Hafıza</Link>
            <Link href="/bulmacalar/istatistik" className={secondaryButtonClass}>İstatistikler</Link>
            {isStaff && <Link href="/bulmacalar/yeni" className={secondaryButtonClass}>Bulmaca oluştur</Link>}
          </div>
        }
      />

      <div className="grid grid-cols-3 gap-3">
        {[["Deneme", stats.total], ["Çözülen", stats.uniqueSolved], ["Başarı", stats.rate === null ? "—" : `%${stats.rate}`]].map(([l, n]) => (
          <div key={l} className="rounded-xl border border-zinc-200 bg-white shadow-sm dark:bg-zinc-900 p-4 dark:border-zinc-800">
            <p className="text-sm text-zinc-500">{l}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">{n}</p>
          </div>
        ))}
      </div>

      <Section title="Antrenman" hint="Filtreye uyan ve daha önce denemediğin rastgele bir bulmaca açılır.">
        <form action="/bulmacalar/sonraki" method="get" className="flex flex-wrap items-end gap-3">
          <Field label="Tema">
            <select name="tema" defaultValue="" className={`${inputClass} w-52`}>
              <option value="">Karışık</option>
              {themes.map((t) => <option key={t} value={t}>{themeLabel(t)}</option>)}
            </select>
          </Field>
          <Field label="En az zorluk"><input name="min" type="number" min={0} max={3500} placeholder="800" className={`${inputClass} w-28`} /></Field>
          <Field label="En çok zorluk"><input name="max" type="number" min={0} max={3500} placeholder="1600" className={`${inputClass} w-28`} /></Field>
          <button className={`${primaryButtonClass} py-2`}>Başla</button>
        </form>
      </Section>

      {isStaff && (
        <Section title="Kulübün bulmacaları">
          {clubPuzzles.length === 0 ? (
            <p className="text-sm text-zinc-500">Henüz kulübe özel bulmaca yok.</p>
          ) : (
            <ul className="grid gap-2 sm:grid-cols-2">
              {clubPuzzles.map((p) => (
                <li key={p.id}>
                  <Link href={`/bulmacalar/${p.id}`} className="block rounded-lg border border-zinc-200 p-3 text-sm hover:border-zinc-900 dark:border-zinc-800 dark:hover:border-zinc-300">
                    <span className="font-medium">Zorluk {p.rating}</span> · {p.createdBy?.name}
                    <span className="block text-zinc-500">{p.themes.map((t) => themeLabel(t.theme)).join(", ") || "Tema yok"}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Section>
      )}
    </>
  );
}

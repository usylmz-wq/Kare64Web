import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { getClubDb, getViewer } from "@/lib/auth";
import { OpeningLevel, OpeningLevelLabel, Role, isOpeningLevel } from "@/lib/constants";
import { ActionForm } from "../action-form";
import { Field, Loading, PageTitle, Section, inputClass } from "../ui";
import { saveOpeningAction } from "./actions";
import { LevelSelect } from "./level-select";

export const metadata: Metadata = { title: "Açılışlar — Kare64" };
type Search = Promise<{ seviye?: string }>;

const LEVELS = Object.values(OpeningLevel);
const LEVEL_HINT: Record<OpeningLevel, string> = {
  BASIC: "İlk öğrenilecek açılışlar: ana fikirler, kısa varyantlar.",
  ADVANCED: "Turnuvada oynayacağın açılışlar: her birinde ana hat ve rakibin sık seçtiği iki yol.",
  MASTER: "Açılıştan orta oyuna geçiş: hangi piyon yapısı çıkar, iki taraf neyi hedefler, hangi kırılma ne zaman gelir.",
};

// 16.6 Açılış kütüphanesi: eğitmen varyantları hazırlar, öğrenci ağaçta gezer ve antrenman yapar
// 17.5 Seviyeler: Temel / Turnuva / Uzman sekmeleri
export default function OpeningsPage({ searchParams }: { searchParams: Search }) {
  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle title="Açılışlar" sub="Kulübün açılış kütüphanesi: hamle ağacında gez, antrenmanla ezberle." />
      <Suspense fallback={<Loading />}>
        <Openings searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Openings({ searchParams }: { searchParams: Search }) {
  const v = await getViewer([Role.ADMIN, Role.COACH, Role.STUDENT]);
  const staff = v.role !== Role.STUDENT;
  const db = await getClubDb();
  const { seviye } = await searchParams;
  const level: OpeningLevel = seviye && isOpeningLevel(seviye) ? seviye : OpeningLevel.BASIC;
  const openings = await db.opening.findMany({
    select: { id: true, name: true, color: true, level: true, description: true, _count: { select: { lines: true, chapters: true } } },
    orderBy: { name: "asc" },
  });
  const count = (l: string) => openings.filter((o) => o.level === l).length;
  const shown = openings.filter((o) => o.level === level);
  const byColor = (c: string) => shown.filter((o) => o.color === c);

  return (
    <>
      <nav className="mb-2 grid grid-cols-3 gap-2">
        {LEVELS.map((l, i) => (
          <Link
            key={l}
            href={`/acilislar?seviye=${l}`}
            className={`rounded-xl border px-3 py-3 text-center transition ${l === level ? "border-brand bg-brand text-white shadow-sm" : "border-zinc-200 bg-white hover:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-900"}`}
          >
            <span className="block text-xs opacity-70">{"★".repeat(i + 1)}</span>
            <span className="block font-semibold">{OpeningLevelLabel[l]}</span>
            <span className="block text-xs opacity-80">{count(l)} açılış</span>
          </Link>
        ))}
      </nav>
      <p className="mb-5 text-sm text-zinc-500">{LEVEL_HINT[level]}</p>

      {shown.length === 0 && <p className="mb-6 text-sm text-zinc-500">Bu seviyede henüz açılış yok.{staff ? " Aşağıdan ekleyebilirsin." : ""}</p>}
      {(["w", "b"] as const).map((c) =>
        byColor(c).length === 0 ? null : (
          <section key={c} className="mb-6">
            <h2 className="mb-2 font-semibold">{c === "w" ? "♔ Beyazla" : "♚ Siyahla"}</h2>
            <ul className="grid gap-2 sm:grid-cols-2">
              {byColor(c).map((o) => (
                <li key={o.id}>
                  <Link href={`/acilislar/${o.id}`} className="block rounded-xl border border-zinc-200 bg-white p-4 shadow-sm transition hover:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-600">
                    <span className="block font-semibold">{o.name}</span>
                    <span className="block text-sm text-zinc-500">{o._count.chapters ? `${o._count.chapters} bölüm · ` : ""}{o._count.lines} varyant{o.description ? ` · ${o.description}` : ""}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ),
      )}

      {staff && (
        <Section title="Yeni açılış">
          <ActionForm action={saveOpeningAction.bind(null, null)} submitLabel="Oluştur" resetOnSuccess>
            <Field label="Ad"><input name="name" required maxLength={200} placeholder="Ör. İtalyan Oyunu" className={inputClass} /></Field>
            <fieldset className="flex gap-4">
              <legend className="mb-1 text-sm font-medium">Öğrenci hangi renkle oynayacak?</legend>
              <label className="flex items-center gap-1.5 text-sm"><input type="radio" name="color" value="w" defaultChecked /> Beyaz</label>
              <label className="flex items-center gap-1.5 text-sm"><input type="radio" name="color" value="b" /> Siyah</label>
            </fieldset>
            <LevelSelect defaultValue={level} />
            <Field label="Açıklama (isteğe bağlı)"><input name="description" maxLength={1000} placeholder="Ör. Merkezi tut, fili c4'e çıkar" className={inputClass} /></Field>
          </ActionForm>
        </Section>
      )}
    </>
  );
}

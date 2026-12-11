import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getViewer } from "@/lib/auth";
import { Role } from "@/lib/constants";
import { getWorld, levelProgress } from "@/lib/learn/service";
import { LevelType, STAGES } from "@/lib/learn/types";
import { ActionForm } from "../../action-form";
import { Field, Loading, PageTitle, Section, inputClass } from "../../ui";
import { addLevelAction } from "../actions";

export const metadata: Metadata = { title: "Dünya — Kare64" };
type Params = Promise<{ worldId: string }>;

const TYPE_LABEL: Record<string, string> = {
  FIND_SQUARE: "Kareyi bul", PIECE_MOVES: "Gidebileceği kareler", REACH_TARGET: "Hedef avı", BEST_MOVE: "En iyi hamle", SAFE_SQUARE: "Güvenli kare",
};

export default function WorldPage({ params }: { params: Params }) {
  return (
    <div className="mx-auto max-w-4xl">
      <Suspense fallback={<Loading />}>
        <World params={params} />
      </Suspense>
    </div>
  );
}

async function World({ params }: { params: Params }) {
  const v = await getViewer();
  const { worldId } = await params;
  const w = await getWorld(v.clubId, worldId);
  if (!w) notFound();
  const stars = await levelProgress(v.clubId, v.userId, w.id);
  const canEdit = w.clubId === v.clubId && (v.role === Role.ADMIN || v.role === Role.COACH);

  return (
    <>
      <PageTitle title={`${w.icon} ${w.title}`} sub={w.description ?? undefined} back={["/ogren", "Öğren"]} />
      {[1, 2, 3, 4].map((stage) => {
        const levels = w.levels.filter((l) => l.stage === stage);
        if (levels.length === 0) return null;
        return (
          <section key={stage} className="mb-6">
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-zinc-500">{stage}. {STAGES[stage]}</h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {levels.map((l, i) => {
                const s = stars.get(l.id) ?? 0;
                return (
                  <Link key={l.id} href={`/ogren/seviye/${l.id}`} className={`rounded-xl border p-3 transition hover:border-zinc-900 dark:hover:border-zinc-300 ${s ? "border-green-300 bg-green-50/60 dark:border-green-900 dark:bg-green-950/20" : "border-zinc-200 dark:border-zinc-800"}`}>
                    <p className="text-xs text-zinc-500">{i + 1} · {TYPE_LABEL[l.type] ?? l.type}{l.timeLimitSec ? ` · ${l.timeLimitSec} sn` : ""}</p>
                    <p className="mt-1 font-medium">{l.title}</p>
                    <p className="mt-1 tracking-wider" aria-label={`${s} yıldız`}>{[1, 2, 3].map((k) => <span key={k} className={k <= s ? "" : "opacity-20 grayscale"}>⭐</span>)}</p>
                  </Link>
                );
              })}
            </div>
          </section>
        );
      })}
      {w.levels.length === 0 && <p className="text-sm text-zinc-500">Bu dünyada henüz seviye yok.</p>}

      {canEdit && (
        <Section title="Seviye ekle" hint="FEN'i lichess.org/editor ile hazırlayabilirsin. Kareler ve hamleler: e4, e2e4 gibi; birden çoksa virgülle.">
          <ActionForm action={addLevelAction.bind(null, w.id)} submitLabel="Seviye ekle" resetOnSuccess className="grid gap-4 sm:grid-cols-2">
            <Field label="Başlık"><input name="title" required className={inputClass} /></Field>
            <Field label="Bölüm">
              <select name="stage" defaultValue="1" className={inputClass}>{[1, 2, 3, 4].map((s) => <option key={s} value={s}>{s}. {STAGES[s]}</option>)}</select>
            </Field>
            <Field label="Tür">
              <select name="type" defaultValue={LevelType.BEST_MOVE} className={inputClass}>
                {Object.entries(TYPE_LABEL).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
              </select>
            </Field>
            <Field label="Süre (sn, isteğe bağlı)"><input name="timeLimitSec" type="number" min={10} max={600} className={inputClass} /></Field>
            <div className="sm:col-span-2"><Field label="FEN (kareyi bul hariç)"><input name="fen" className={`${inputClass} font-mono text-xs`} placeholder="4k3/8/8/8/3R4/8/8/4K3 w - - 0 1" /></Field></div>
            <Field label="Taşın karesi (gidebileceği kareler / hedef avı / güvenli kare)"><input name="square" placeholder="d4" className={inputClass} /></Field>
            <Field label="Hedefler (hedef avı)"><input name="targets" placeholder="a5, d5" className={inputClass} /></Field>
            <Field label="Kabul (en iyi hamle)">
              <select name="accept" defaultValue="mate" className={inputClass}>
                <option value="mate">Mat eden her hamle</option><option value="check">Şah çeken her hamle</option><option value="capture">Taş alan her hamle</option>
              </select>
            </Field>
            <Field label="…ya da sadece şu hamle(ler)"><input name="moves" placeholder="d1a4" className={inputClass} /></Field>
            <Field label="Yönerge (en iyi hamle)"><input name="prompt" placeholder="Bedava taşı al!" className={inputClass} /></Field>
            <Field label="Tur sayısı (kareyi bul)"><input name="rounds" type="number" min={1} max={40} defaultValue={10} className={inputClass} /></Field>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="showCoords" defaultChecked /> Koordinatları göster (kareyi bul)</label>
          </ActionForm>
        </Section>
      )}
    </>
  );
}

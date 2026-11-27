import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { getViewer } from "@/lib/auth";
import { Role } from "@/lib/constants";
import { worldsWithProgress } from "@/lib/learn/service";
import { ActionForm } from "../action-form";
import { Field, Loading, PageTitle, Section, inputClass, secondaryButtonClass } from "../ui";
import { createWorldAction } from "./actions";

export const metadata: Metadata = { title: "Öğren — Kare64" };

// 13 Öğrenme yolu: dünyalar + ilerleme
export default function LearnPage() {
  return (
    <div className="mx-auto max-w-5xl">
      <Suspense fallback={<Loading />}>
        <Worlds />
      </Suspense>
    </div>
  );
}

async function Worlds() {
  const v = await getViewer();
  const staff = v.role === Role.ADMIN || v.role === Role.COACH;
  const worlds = await worldsWithProgress(v.clubId, v.userId);
  const totalStars = worlds.reduce((s, w) => s + w.stars, 0);
  const maxStars = worlds.reduce((s, w) => s + w.levels * 3, 0);

  return (
    <>
      <PageTitle
        title="Öğren"
        sub={`Adım adım satranç · ⭐ ${totalStars}/${maxStars}`}
        action={staff ? <Link href="/ogren/ilerleme" className={secondaryButtonClass}>Öğrenci ilerlemesi</Link> : undefined}
      />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {worlds.map((w, i) => {
          const pct = w.levels ? Math.round((w.done / w.levels) * 100) : 0;
          return (
            <Link key={w.id} href={`/ogren/${w.id}`} className="group rounded-2xl border border-zinc-200 p-5 transition hover:-translate-y-0.5 hover:border-zinc-900 hover:shadow-sm dark:border-zinc-800 dark:hover:border-zinc-300">
              <div className="flex items-start justify-between">
                <span className="text-4xl" aria-hidden>{w.icon}</span>
                <span className="text-xs text-zinc-500">{w.clubId ? "Kulübün dünyası" : `${i + 1}. dünya`}</span>
              </div>
              <p className="mt-3 text-lg font-semibold">{w.title}</p>
              {w.description && <p className="mt-1 line-clamp-2 text-sm text-zinc-500">{w.description}</p>}
              <div className="mt-4 h-2 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                <div className="h-full rounded-full bg-green-600" style={{ width: `${pct}%` }} />
              </div>
              <p className="mt-1.5 flex justify-between text-xs text-zinc-500">
                <span>{w.done}/{w.levels} seviye</span>
                <span>⭐ {w.stars}/{w.levels * 3}</span>
              </p>
            </Link>
          );
        })}
      </div>

      {staff && (
        <Section title="Kulübe özel dünya oluştur" hint="Kendi seviyelerini ekleyebileceğin bir dünya. Sadece bu kulübün üyeleri görür.">
          <ActionForm action={createWorldAction} submitLabel="Dünya oluştur" className="grid gap-4 sm:grid-cols-[1fr_6rem]">
            <Field label="Ad"><input name="title" required className={inputClass} /></Field>
            <Field label="Simge"><input name="icon" defaultValue="♞" className={inputClass} /></Field>
            <div className="sm:col-span-2"><Field label="Açıklama"><input name="description" className={inputClass} /></Field></div>
          </ActionForm>
        </Section>
      )}
    </>
  );
}

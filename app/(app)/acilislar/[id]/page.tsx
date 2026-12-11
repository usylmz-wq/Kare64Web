import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getViewer } from "@/lib/auth";
import Link from "next/link";
import { ChapterKindLabel, OpeningLevelLabel, Role, isChapterKind, isOpeningLevel } from "@/lib/constants";
import { findOpening } from "@/lib/openings";
import { prisma } from "@/lib/tenant-db";
import { ActionForm } from "../../action-form";
import { Field, Loading, PageTitle, Section, dangerButtonClass, inputClass, primaryButtonClass } from "../../ui";
import { deleteOpeningAction, moveChapterAction, saveOpeningAction } from "../actions";
import { ChapterForm } from "../chapter-form";
import { OpeningBoard } from "./opening-board";
import { LevelSelect } from "../level-select";

export const metadata: Metadata = { title: "Açılış — Kare64" };
type Params = Promise<{ id: string }>;

export default function OpeningPage({ params }: { params: Params }) {
  return (
    <div className="mx-auto max-w-5xl">
      <Suspense fallback={<Loading />}>
        <Opening params={params} />
      </Suspense>
    </div>
  );
}

async function Opening({ params }: { params: Params }) {
  const v = await getViewer([Role.ADMIN, Role.COACH, Role.STUDENT]);
  const staff = v.role !== Role.STUDENT;
  const { id } = await params;
  const opening = await findOpening(v.clubId, id); // kulüp kontrolü
  if (!opening) notFound();
  // OpeningLine'da clubId yok → üst kayıt (opening) yukarıda bu kulübe ait diye doğrulandı (kural 1)
  const [lines, chapters] = await Promise.all([
    prisma.openingLine.findMany({ where: { openingId: id }, select: { id: true, moves: true }, orderBy: { moves: "asc" } }),
    // 19.1 Bölümler
    prisma.openingChapter.findMany({ where: { openingId: id }, select: { id: true, title: true, kind: true, moves: true }, orderBy: [{ order: "asc" }, { createdAt: "asc" }] }),
  ]);
  const small = "rounded px-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 disabled:opacity-30 dark:hover:bg-zinc-800";

  return (
    <>
      <PageTitle
        title={opening.name}
        sub={`${isOpeningLevel(opening.level) ? OpeningLevelLabel[opening.level] : ""} · ${opening.color === "w" ? "♔ Beyazla" : "♚ Siyahla"} · ${lines.length} varyant${opening.description ? ` · ${opening.description}` : ""}`}
        back={[`/acilislar?seviye=${opening.level}`, "Açılışlar"]}
        action={chapters.length > 0 ? <Link href={`/acilislar/${id}/bolum/${chapters[0].id}`} className={primaryButtonClass}>▶ Anlatımlı başla</Link> : undefined}
      />
      <Section title={`Bölümler (${chapters.length})`} hint="Anlatımlı dersler: hamleler sırayla oynatılır, açıklamalar okunur.">
        {chapters.length === 0 ? (
          <p className="text-sm text-zinc-500">Henüz bölüm yok.{staff ? " Aşağıdan açıklamalı PGN yapıştırarak ekleyebilirsin." : ""}</p>
        ) : (
          <ol className="flex flex-col divide-y divide-zinc-200 dark:divide-zinc-800">
            {chapters.map((c, i) => (
              <li key={c.id} className="flex items-center gap-2 py-2">
                <Link href={`/acilislar/${id}/bolum/${c.id}`} className="group flex min-w-0 flex-1 items-center gap-3">
                  <span className="w-7 shrink-0 text-right text-sm font-semibold tabular-nums text-zinc-400">{String(i + 1).padStart(2, "0")}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium group-hover:underline">{c.title}</span>
                    <span className="block text-xs text-zinc-500">{isChapterKind(c.kind) ? ChapterKindLabel[c.kind] : ""} · {c.moves.split(" ").length} hamle</span>
                  </span>
                </Link>
                {staff && (
                  <span className="flex shrink-0">
                    <ActionForm action={moveChapterAction.bind(null, c.id, -1)} submitLabel="↑" pendingLabel="…" className="flex" buttonClassName={small} />
                    <ActionForm action={moveChapterAction.bind(null, c.id, 1)} submitLabel="↓" pendingLabel="…" className="flex" buttonClassName={small} />
                  </span>
                )}
              </li>
            ))}
          </ol>
        )}
      </Section>
      {staff && (
        <Section title="Yeni bölüm">
          <ChapterForm openingId={opening.id} />
        </Section>
      )}

      <h2 className="mb-2 mt-8 font-semibold">Varyant ağacı ve antrenman</h2>
      <OpeningBoard openingId={opening.id} color={opening.color === "b" ? "b" : "w"} lines={lines} canEdit={staff} />

      {staff && (
        <Section title="Açılışı düzenle">
          <ActionForm action={saveOpeningAction.bind(null, opening.id)} submitLabel="Kaydet">
            <Field label="Ad"><input name="name" required maxLength={200} defaultValue={opening.name} className={inputClass} /></Field>
            <fieldset className="flex gap-4">
              <legend className="mb-1 text-sm font-medium">Öğrencinin rengi</legend>
              <label className="flex items-center gap-1.5 text-sm"><input type="radio" name="color" value="w" defaultChecked={opening.color === "w"} /> Beyaz</label>
              <label className="flex items-center gap-1.5 text-sm"><input type="radio" name="color" value="b" defaultChecked={opening.color === "b"} /> Siyah</label>
            </fieldset>
            <LevelSelect defaultValue={opening.level} />
            <Field label="Açıklama"><input name="description" maxLength={1000} defaultValue={opening.description ?? ""} className={inputClass} /></Field>
          </ActionForm>
          <ActionForm action={deleteOpeningAction.bind(null, opening.id)} submitLabel="Açılışı sil" confirmText="Açılış tüm varyantlarıyla silinsin mi?" className="mt-4 flex" buttonClassName={dangerButtonClass} />
        </Section>
      )}
    </>
  );
}

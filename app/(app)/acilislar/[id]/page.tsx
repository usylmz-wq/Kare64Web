import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getViewer } from "@/lib/auth";
import { OpeningLevelLabel, Role, isOpeningLevel } from "@/lib/constants";
import { findOpening } from "@/lib/openings";
import { prisma } from "@/lib/tenant-db";
import { ActionForm } from "../../action-form";
import { Field, Loading, PageTitle, Section, dangerButtonClass, inputClass } from "../../ui";
import { deleteOpeningAction, saveOpeningAction } from "../actions";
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
  const lines = await prisma.openingLine.findMany({ where: { openingId: id }, select: { id: true, moves: true }, orderBy: { moves: "asc" } });

  return (
    <>
      <PageTitle
        title={opening.name}
        sub={`${isOpeningLevel(opening.level) ? OpeningLevelLabel[opening.level] : ""} · ${opening.color === "w" ? "♔ Beyazla" : "♚ Siyahla"} · ${lines.length} varyant${opening.description ? ` · ${opening.description}` : ""}`}
        back={[`/acilislar?seviye=${opening.level}`, "Açılışlar"]}
      />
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

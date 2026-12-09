import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getViewer } from "@/lib/auth";
import { getPuzzle, themeLabel } from "@/lib/puzzles";
import { findAssignment } from "@/lib/assignments";
import Link from "next/link";
import { Role } from "@/lib/constants";
import { Loading, PageTitle, secondaryButtonClass } from "../../ui";
import { PuzzleSolver } from "../puzzle-solver";

export const metadata: Metadata = { title: "Bulmaca — Kare64" };
type Params = Promise<{ id: string }>;
type Search = Promise<{ odev?: string; tema?: string; min?: string; max?: string }>;

export default function PuzzlePage({ params, searchParams }: { params: Params; searchParams: Search }) {
  return (
    <div className="mx-auto max-w-5xl">
      <Suspense fallback={<Loading />}>
        <Puzzle params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Puzzle({ params, searchParams }: { params: Params; searchParams: Search }) {
  const v = await getViewer();
  const { id } = await params;
  const sp = await searchParams;
  const p = await getPuzzle(v.clubId, id); // ortak havuz + bu kulübün bulmacaları
  if (!p) notFound();

  // Ödevden gelindiyse geri dönüş ödeve; değilse aynı filtrelerle sıradaki bulmaca
  const assignment = sp.odev ? await findAssignment(v, sp.odev) : null;
  const filters = new URLSearchParams(Object.entries({ tema: sp.tema, min: sp.min, max: sp.max }).filter(([, x]) => x) as [string, string][]);
  const backHref = assignment ? `/odevler/${assignment.id}` : undefined;

  return (
    <>
      <PageTitle
        title="Bulmaca"
        back={assignment ? [backHref!, assignment.title] : ["/bulmacalar", "Bulmacalar"]}
        sub={[`Zorluk ${p.rating}`, ...p.themes.map((t) => themeLabel(t.theme))].join(" · ")}
        action={v.role !== Role.STUDENT && v.role !== Role.PARENT ? <Link href={`/sunum?bulmaca=${p.id}`} className={secondaryButtonClass}>📺 Sınıfta göster</Link> : undefined}
      />
      <PuzzleSolver
        key={p.id}
        puzzle={{ id: p.id, fen: p.fen, moves: p.moves, source: p.source }}
        nextHref={backHref ?? `/bulmacalar/sonraki?${filters}`}
        backHref={backHref}
      />
    </>
  );
}

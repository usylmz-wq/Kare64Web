import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getViewer } from "@/lib/auth";
import { getLevel } from "@/lib/learn/service";
import { STAGES } from "@/lib/learn/types";
import { Loading, PageTitle } from "../../../ui";
import { LevelPlayer } from "./level-player";

export const metadata: Metadata = { title: "Seviye — Kare64" };
type Params = Promise<{ levelId: string }>;

export default function LevelPage({ params }: { params: Params }) {
  return (
    <div className="mx-auto max-w-4xl">
      <Suspense fallback={<Loading />}>
        <Level params={params} />
      </Suspense>
    </div>
  );
}

async function Level({ params }: { params: Params }) {
  const v = await getViewer();
  const { levelId } = await params;
  const l = await getLevel(v.clubId, levelId);
  if (!l) notFound();
  return (
    <>
      <PageTitle title={l.title} sub={`${l.world.title} · ${STAGES[l.stage]}`} back={[`/ogren/${l.world.id}`, l.world.title]} />
      <LevelPlayer key={l.id} level={{ id: l.id, type: l.type, title: l.title, data: l.data, timeLimitSec: l.timeLimitSec }} worldId={l.world.id} />
    </>
  );
}

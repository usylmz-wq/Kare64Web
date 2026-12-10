import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { getViewer } from "@/lib/auth";
import { Role, SimulStatus } from "@/lib/constants";
import { findSimul, simulScore, timeLabel } from "@/lib/simuls";
import { Loading, PageTitle } from "../../ui";
import { SimulBoards } from "./simul-boards";

export const metadata: Metadata = { title: "Simultane — Kare64" };
type Params = Promise<{ id: string }>;

export default function SimulPage({ params }: { params: Params }) {
  return (
    <div className="mx-auto max-w-7xl">
      <Suspense fallback={<Loading />}>
        <Simul params={params} />
      </Suspense>
    </div>
  );
}

async function Simul({ params }: { params: Params }) {
  const v = await getViewer([Role.ADMIN, Role.COACH, Role.STUDENT]);
  const { id } = await params;
  const s = await findSimul(v.clubId, id); // kulüp kontrolü (dbForClub)
  if (!s) notFound();

  // Öğrenci: kendi tahtasına gider (diğer tahtaları izleyemez — canlı oyundaki izleme kuralıyla aynı)
  if (v.role === Role.STUDENT) {
    const mine = s.games.find((g) => g.whiteId === v.userId || g.blackId === v.userId);
    if (!mine) notFound();
    redirect(`/oyna/${mine.id}`);
  }

  const sc = simulScore(s);
  const isHost = s.hostId === v.userId;
  return (
    <>
      <PageTitle
        title={s.name}
        back={["/simultane", "Simultane"]}
        sub={`${s.host.name} · ${s.hostColor === "w" ? "♔ Beyazla" : "♚ Siyahla"} · ${s.games.length} tahta · ${timeLabel(s.games[0])} · ${s.status === SimulStatus.FINISHED ? "bitti" : "sürüyor"} · ${sc.win} G · ${sc.draw} B · ${sc.loss} M${isHost ? "" : " · izleyici"}`}
      />
      <SimulBoards
        hostColor={s.hostColor === "b" ? "b" : "w"}
        canPlay={isHost}
        boards={s.games.map((g) => ({ id: g.id, opponent: s.hostColor === "w" ? g.black.name : g.white.name }))}
      />
    </>
  );
}

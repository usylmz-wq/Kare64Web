import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { getViewer } from "@/lib/auth";
import { Role, parseClubSettings } from "@/lib/constants";
import { prisma } from "@/lib/tenant-db";
import { Loading, PageTitle, secondaryButtonClass } from "../ui";
import { Lobby } from "./lobby";

export const metadata: Metadata = { title: "Canlı oyun — Kare64" };

export default function PlayPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle title="Canlı oyun" sub="Kulüp üyeleriyle online satranç" action={<Link href="/oyunlar" className={secondaryButtonClass}>Oyun geçmişi</Link>} />
      <Suspense fallback={<Loading />}>
        <Guarded />
      </Suspense>
    </div>
  );
}

async function Guarded() {
  const v = await getViewer();
  const club = await prisma.club.findUnique({ where: { id: v.clubId }, select: { settings: true } });
  if (parseClubSettings(club?.settings).liveGames === false) {
    return <p className="text-sm text-zinc-500">Canlı oyun bu kulüpte kapalı. Kulüp yöneticisi ayarlardan açabilir.</p>;
  }
  return <Lobby canWatch={v.role === Role.ADMIN || v.role === Role.COACH} />;
}

import type { Metadata } from "next";
import { Suspense } from "react";
import { getViewer } from "@/lib/auth";
import { randomPlacements } from "@/lib/puzzles";
import { Loading, PageTitle } from "../../ui";
import { MemoryGame } from "./memory-game";

export const metadata: Metadata = { title: "Hafıza Oyunu — Kare64" };

// 17.7 Hafıza oyunu: pozisyonu birkaç saniye göster, öğrenci taşları yerine koysun.
// Tamamen tarayıcıda oynanır (kayıt yok); rekor tarayıcıda saklanır.
export default function MemoryPage() {
  return (
    <div className="mx-auto max-w-5xl">
      <PageTitle title="Hafıza Oyunu" back={["/bulmacalar", "Bulmacalar"]} sub="Pozisyona iyi bak, taşlar kaybolunca hepsini yerine koy. Her seviyede taş artar, süre kısalır." />
      <Suspense fallback={<Loading />}>
        <Memory />
      </Suspense>
    </div>
  );
}

async function Memory() {
  const v = await getViewer();
  // Gerçek oyun pozisyonları bulmaca havuzundan (Puzzle ortak havuz: kural 1 istisnası); çözüm gönderilmez
  return <MemoryGame placements={await randomPlacements(v.clubId)} />;
}

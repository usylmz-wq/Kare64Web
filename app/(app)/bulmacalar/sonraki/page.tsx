import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getViewer } from "@/lib/auth";
import { nextPuzzleId } from "@/lib/puzzles";
import { Loading } from "../../ui";

type Search = Promise<{ tema?: string; min?: string; max?: string }>;

// Filtreye uyan, henüz denenmemiş rastgele bir bulmacaya yönlendirir
export default function NextPuzzlePage({ searchParams }: { searchParams: Search }) {
  return (
    <Suspense fallback={<Loading />}>
      <Next searchParams={searchParams} />
    </Suspense>
  );
}

async function Next({ searchParams }: { searchParams: Search }) {
  const v = await getViewer();
  const sp = await searchParams;
  const num = (s?: string) => (s && /^\d{1,4}$/.test(s) ? Number(s) : undefined);
  const id = await nextPuzzleId(v.clubId, v.userId, { theme: sp.tema || undefined, min: num(sp.min), max: num(sp.max) });
  if (id) {
    const q = new URLSearchParams(Object.entries(sp).filter(([, x]) => x) as [string, string][]);
    redirect(`/bulmacalar/${id}?${q}`);
  }
  return (
    <div className="mx-auto max-w-md py-12 text-center">
      <p className="text-lg font-semibold">Bu filtreye uyan yeni bulmaca kalmadı 🎉</p>
      <Link href="/bulmacalar" className="mt-4 inline-block underline">Filtreyi değiştir</Link>
    </div>
  );
}

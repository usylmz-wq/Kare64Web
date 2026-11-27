import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TournamentStatus } from "@/lib/constants";
import { publicTournament } from "@/lib/tournament/open";
import { FORMAT_LABEL, RESULT_LABEL, STATUS_LABEL } from "@/lib/tournament/labels";
import { DEFAULT_TZ, formatDate, formatTime } from "@/lib/time";
import { ApplyForm } from "./apply-form";
import { ClubLogo } from "@/components/club-logo";

export const metadata: Metadata = { title: "Turnuva — Kare64" };
type Params = Promise<{ id: string }>;

// 15.2 + 15.3 Herkese açık turnuva sayfası (giriş gerekmez; sadece düzenleyen "herkese açık" yaptıysa)
export default function PublicTournamentPage({ params }: { params: Params }) {
  return (
    <div className="flex min-h-full flex-col bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
      <header className="border-b border-zinc-200 dark:border-zinc-800">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-2 font-bold">
            <span className="grid size-6 grid-cols-2 overflow-hidden rounded border-2 border-zinc-900 dark:border-zinc-100" aria-hidden>
              <span className="bg-zinc-900 dark:bg-zinc-100" /><span /><span /><span className="bg-zinc-900 dark:bg-zinc-100" />
            </span>
            Kare64
          </Link>
          <Link href="/giris" className="text-sm font-medium hover:underline">Giriş yap</Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10">
        <Suspense fallback={<p className="text-zinc-500">Yükleniyor…</p>}>
          <Tournament params={params} />
        </Suspense>
      </main>
      <footer className="border-t border-zinc-200 py-6 text-center text-xs text-zinc-500 dark:border-zinc-800">
        Kare64 ile düzenlendi · <Link href="/kvkk" className="underline">KVKK</Link>
      </footer>
    </div>
  );
}

async function Tournament({ params }: { params: Params }) {
  const { id } = await params;
  const data = await publicTournament(id);
  if (!data) notFound();
  const { t, players, rounds } = data;
  const canApply = t.status === TournamentStatus.REGISTRATION && !t.isOnline;
  const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1).replace(".5", "½").replace("0½", "½"));

  return (
    <>
      <div className="flex items-center gap-3">
        <ClubLogo name={t.club.name} logoUrl={t.club.logoUrl} color={t.club.primaryColor} size={40} />
        <p className="text-sm font-semibold uppercase tracking-wider text-emerald-600">{t.club.name}{t.club.city ? ` · ${t.club.city}` : ""}</p>
      </div>
      <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">{t.name}</h1>
      <div className="mt-3 flex flex-wrap gap-2 text-sm">
        {[STATUS_LABEL[t.status], FORMAT_LABEL[t.format], `${t.initialSec / 60}+${t.incrementSec}`, t.isOnline ? "Online" : "Yüz yüze",
          t.roundCount ? `${t.roundCount} tur` : null, t.startsAt ? `${formatDate(t.startsAt, DEFAULT_TZ)} ${formatTime(t.startsAt, DEFAULT_TZ)}` : null,
        ].filter(Boolean).map((x) => <span key={x} className="rounded-full bg-zinc-100 px-3 py-1 dark:bg-zinc-800">{x}</span>)}
      </div>
      {t.publicNote && <p className="mt-5 max-w-3xl whitespace-pre-wrap leading-relaxed text-zinc-700 dark:text-zinc-300">{t.publicNote}</p>}

      {canApply && (
        <section className="mt-10">
          <h2 className="mb-4 text-xl font-semibold">Kayıt başvurusu</h2>
          <ApplyForm tournamentId={t.id} />
        </section>
      )}

      <section className="mt-10">
        <h2 className="mb-4 text-xl font-semibold">{t.status === TournamentStatus.REGISTRATION ? `Kayıtlı oyuncular (${players.length})` : "Puan tablosu"}</h2>
        {players.length === 0 ? <p className="text-zinc-500">Henüz oyuncu yok.</p> : (
          <div className="overflow-x-auto rounded-2xl border border-zinc-200 dark:border-zinc-800">
            <table className="w-full min-w-[480px] text-left text-sm">
              <thead className="bg-zinc-50 text-xs uppercase text-zinc-500 dark:bg-zinc-900">
                <tr>
                  <th className="px-4 py-2.5">#</th><th className="px-4 py-2.5">Oyuncu</th><th className="px-4 py-2.5">Kulüp</th>
                  {rounds.length > 0 && <><th className="px-4 py-2.5 text-right">Puan</th><th className="px-4 py-2.5 text-right">BH</th><th className="px-4 py-2.5 text-right">SB</th></>}
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {players.map((p, i) => (
                  <tr key={p.id}>
                    <td className="px-4 py-2.5 text-zinc-400">{i + 1}</td>
                    <td className="px-4 py-2.5 font-medium">{p.name}{p.rating ? <span className="font-normal text-zinc-500"> ({p.rating})</span> : null}{p.withdrawn && <span className="ml-1 text-xs text-red-600">çekildi</span>}</td>
                    <td className="px-4 py-2.5 text-zinc-600 dark:text-zinc-400">{p.club ?? "—"}</td>
                    {rounds.length > 0 && <>
                      <td className="px-4 py-2.5 text-right font-semibold tabular-nums">{fmt(p.score)}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums">{fmt(p.buchholz)}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums">{p.sb.toFixed(2).replace(/\.?0+$/, "")}</td>
                    </>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {rounds.map((r) => (
        <section key={r.number} className="mt-8">
          <h2 className="mb-3 text-lg font-semibold">{r.number}. tur</h2>
          <ul className="divide-y divide-zinc-200 rounded-2xl border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
            {r.pairings.map((p) => (
              <li key={p.board} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                <span><span className="mr-3 text-zinc-400">{p.board}.</span>♔ {p.white} {p.black ? <>– ♚ {p.black}</> : <span className="text-zinc-500">(bay)</span>}</span>
                <span className="font-mono font-semibold">{p.result ? RESULT_LABEL[p.result] : <span className="font-sans font-normal text-zinc-400">oynanıyor</span>}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}

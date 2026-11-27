import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getClubDb, getViewer } from "@/lib/auth";
import { GameStatus, PairingResult, Role, TournamentStatus } from "@/lib/constants";
import { prisma } from "@/lib/tenant-db";
import { findTournament } from "@/lib/tournament/service";
import { FORMAT_LABEL, RESULT_LABEL, STATUS_LABEL } from "@/lib/tournament/labels";
import { ActionForm } from "../../action-form";
import { Field, Loading, PageTitle, Section, dangerButtonClass, inputClass, primaryButtonClass, secondaryButtonClass } from "../../ui";
import { OpenPanel } from "./open-panel";
import { addPlayerAction, finishTournamentAction, registerSelfAction, removePlayerAction, setResultAction, startRoundAction } from "../actions";

export const metadata: Metadata = { title: "Turnuva — Kare64" };
type Params = Promise<{ id: string }>;

export default function TournamentPage({ params }: { params: Params }) {
  return (
    <div className="mx-auto max-w-5xl">
      <Suspense fallback={<Loading />}>
        <Tournament params={params} />
      </Suspense>
    </div>
  );
}

async function Tournament({ params }: { params: Params }) {
  const v = await getViewer();
  const { id } = await params;
  const t = await findTournament(v.clubId, id); // sadece bu kulübün turnuvası
  if (!t) notFound();
  const db = await getClubDb();
  const staff = v.role === Role.ADMIN || v.role === Role.COACH;

  const [players, rounds, candidates] = await Promise.all([
    prisma.tournamentPlayer.findMany({
      where: { tournamentId: t.id },
      include: { user: { select: { name: true, isGuest: true, guestClubName: true, ukdRating: true } } },
      orderBy: [{ score: "desc" }, { tiebreak1: "desc" }, { tiebreak2: "desc" }, { seed: "asc" }],
    }),
    prisma.round.findMany({
      where: { tournamentId: t.id },
      orderBy: { number: "desc" },
      include: {
        pairings: {
          orderBy: { board: "asc" },
          include: {
            white: { select: { name: true } }, black: { select: { name: true } },
            games: { select: { id: true, status: true }, orderBy: { createdAt: "desc" }, take: 1 },
          },
        },
      },
    }),
    staff && t.status === TournamentStatus.REGISTRATION
      ? db.clubMember.findMany({
          where: { isActive: true, role: { in: [Role.STUDENT, Role.COACH] } },
          select: { user: { select: { id: true, name: true } }, rating: true },
          orderBy: { user: { name: "asc" } },
        })
      : [],
  ]);
  const ratings = new Map(
    (await db.clubMember.findMany({ where: { userId: { in: players.map((p) => p.userId) } }, select: { userId: true, rating: true } })).map((m) => [m.userId, m.rating]),
  );
  const registered = new Set(players.map((p) => p.userId));
  const me = players.find((p) => p.userId === v.userId);
  const lastRound = rounds[0];
  const roundDone = !lastRound || lastRound.pairings.every((p) => p.result);
  const fmtScore = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1).replace(".5", "½").replace("0½", "½"));

  return (
    <>
      <PageTitle
        title={t.name}
        back={["/turnuvalar", "Turnuvalar"]}
        sub={`${FORMAT_LABEL[t.format]} · ${t.initialSec / 60}+${t.incrementSec} · ${t.isOnline ? "online" : "yüz yüze"} · ${t.isRated ? "puanlı" : "puansız"} · ${STATUS_LABEL[t.status]}${t.roundCount ? ` · ${rounds.length}/${t.roundCount}. tur` : ""}`}
      />

      {/* Öğrencinin kendi kaydı */}
      {v.role === Role.STUDENT && t.status === TournamentStatus.REGISTRATION && (
        <div className="mb-4">
          {me ? (
            <ActionForm action={removePlayerAction.bind(null, t.id, v.userId)} submitLabel="Kaydımı sil" buttonClassName={dangerButtonClass} />
          ) : (
            <ActionForm action={registerSelfAction.bind(null, t.id)} submitLabel="Turnuvaya katıl" buttonClassName={primaryButtonClass} />
          )}
        </div>
      )}

      {/* Yönetim */}
      {staff && t.status !== TournamentStatus.FINISHED && (
        <div className="mb-6 flex flex-wrap gap-3">
          {(t.status === TournamentStatus.REGISTRATION || (roundDone && rounds.length < t.roundCount)) && (
            <ActionForm
              action={startRoundAction.bind(null, t.id)}
              submitLabel={rounds.length === 0 ? "Turnuvayı başlat (1. tur)" : `${rounds.length + 1}. turu başlat`}
              buttonClassName={primaryButtonClass}
              confirmText={rounds.length === 0 ? "Kayıtlar kapanıp 1. tur eşlendirilecek. Emin misin?" : undefined}
            />
          )}
          {t.status === TournamentStatus.RUNNING && roundDone && (
            <ActionForm action={finishTournamentAction.bind(null, t.id)} submitLabel="Turnuvayı bitir" buttonClassName={secondaryButtonClass} confirmText="Turnuva bitirilsin mi? Puan tablosu kesinleşir." />
          )}
        </div>
      )}

      {/* 9.6 Puan tablosu */}
      <Section title={`Puan tablosu (${players.length} oyuncu)`} className="mt-0">
        {players.length === 0 ? <p className="text-sm text-zinc-500">Henüz kayıtlı oyuncu yok.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] text-left text-sm">
              <thead className="text-xs uppercase text-zinc-500">
                <tr><th className="py-2 pr-2">#</th><th className="py-2">Oyuncu</th><th className="py-2 text-right">Puan</th><th className="py-2 text-right" title="Rakiplerin puan toplamı">Buchholz</th><th className="py-2 text-right" title="Yenilen rakiplerin puanı + berabere kalınanların yarısı">S-B</th>{staff && t.status === TournamentStatus.REGISTRATION && <th />}</tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {players.map((p, i) => (
                  <tr key={p.userId} className={p.userId === v.userId ? "bg-zinc-50 dark:bg-zinc-900" : ""}>
                    <td className="py-2 pr-2 text-zinc-500">{i + 1}</td>
                    <td className="py-2">
                      {p.user.name}{" "}
                      {p.user.isGuest ? (
                        <span className="text-xs text-zinc-500">
                          <span className="rounded bg-sky-100 px-1.5 py-0.5 font-medium text-sky-800 dark:bg-sky-900/40 dark:text-sky-300">misafir</span>
                          {p.user.guestClubName ? ` ${p.user.guestClubName}` : ""}{p.user.ukdRating ? ` · UKD ${p.user.ukdRating}` : ""}
                        </span>
                      ) : (
                        <span className="text-zinc-500">({ratings.get(p.userId) ?? "—"})</span>
                      )}
                      {p.withdrawn && <span className="ml-1 text-xs text-red-600">çekildi</span>}
                    </td>
                    <td className="py-2 text-right font-semibold tabular-nums">{fmtScore(p.score)}</td>
                    <td className="py-2 text-right tabular-nums">{fmtScore(p.tiebreak1)}</td>
                    <td className="py-2 text-right tabular-nums">{p.tiebreak2.toFixed(2).replace(/\.?0+$/, "")}</td>
                    {staff && t.status === TournamentStatus.REGISTRATION && (
                      <td className="py-2 text-right"><ActionForm action={removePlayerAction.bind(null, t.id, p.userId)} submitLabel="Çıkar" className="inline-flex" buttonClassName={dangerButtonClass} /></td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {staff && t.status === TournamentStatus.REGISTRATION && candidates.some((c) => !registered.has(c.user.id)) && (
          <ActionForm action={addPlayerAction.bind(null, t.id)} submitLabel="Oyuncu ekle" className="mt-4 flex flex-wrap items-end gap-3" buttonClassName={secondaryButtonClass}>
            <Field label="Oyuncu">
              <select name="userId" defaultValue="" className={`${inputClass} w-64`}>
                <option value="" disabled>Seç…</option>
                {candidates.filter((c) => !registered.has(c.user.id)).map((c) => <option key={c.user.id} value={c.user.id}>{c.user.name} ({c.rating})</option>)}
              </select>
            </Field>
          </ActionForm>
        )}
      </Section>

      {staff && <OpenPanel t={t} />}

      {/* Turlar ve eşleşmeler */}
      {rounds.map((r) => (
        <Section key={r.id} title={`${r.number}. tur`}>
          <ul className="flex flex-col gap-2">
            {r.pairings.map((p) => {
              const game = p.games[0];
              const mine = p.whiteId === v.userId || p.blackId === v.userId;
              return (
                <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span>
                    <span className="mr-2 text-zinc-400">{p.board}.</span>
                    ♔ {p.white.name} {p.black ? <>– ♚ {p.black.name}</> : <span className="text-zinc-500">(bay)</span>}
                  </span>
                  <span className="flex items-center gap-2">
                    {p.result ? (
                      <span className="font-mono font-semibold">{RESULT_LABEL[p.result]}</span>
                    ) : game?.status === GameStatus.ACTIVE && (mine || staff) ? (
                      <Link href={`/oyna/${game.id}`} className="rounded-lg bg-zinc-900 px-3 py-1 text-white dark:bg-zinc-100 dark:text-zinc-900">{mine ? "Oyna" : "İzle"}</Link>
                    ) : (
                      <span className="text-zinc-500">bekleniyor</span>
                    )}
                    {game && p.result && game.status === GameStatus.FINISHED && <Link href={`/oyunlar/${game.id}`} className="text-zinc-500 underline">oyun</Link>}
                    {/* 9.5 Elle sonuç (yüz yüze, ya da online oyuncu gelmediyse) */}
                    {staff && t.status === TournamentStatus.RUNNING && p.blackId && p.result !== PairingResult.BYE && (!t.isOnline || !p.result) && (
                      <ActionForm action={setResultAction.bind(null, p.id)} submitLabel="Kaydet" className="flex items-center gap-1" buttonClassName={secondaryButtonClass}>
                        <select name="result" defaultValue={p.result ?? ""} className={`${inputClass} w-32 py-1`} aria-label="Sonuç">
                          <option value="" disabled>Sonuç…</option>
                          <option value={PairingResult.WHITE_WIN}>1 – 0</option>
                          <option value={PairingResult.DRAW}>½ – ½</option>
                          <option value={PairingResult.BLACK_WIN}>0 – 1</option>
                          <option value={PairingResult.BLACK_FORFEIT}>+ / – (siyah gelmedi)</option>
                          <option value={PairingResult.WHITE_FORFEIT}>– / + (beyaz gelmedi)</option>
                        </select>
                      </ActionForm>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        </Section>
      ))}
    </>
  );
}

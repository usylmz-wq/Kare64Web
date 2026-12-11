import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getClubDb, getViewer } from "@/lib/auth";
import { ChapterKindLabel, Role, isChapterKind } from "@/lib/constants";
import { findChapter, findOpening, parseStars } from "@/lib/openings";
import { audioFor } from "@/lib/audio";
import { chapterToPgn, parseComments } from "@/lib/opening-chapter";
import { ActionForm } from "../../../../action-form";
import { Loading, Section, dangerButtonClass } from "../../../../ui";
import { deleteChapterAction, deleteChapterAudioAction, saveChapterAudioAction, saveChapterResultAction } from "../../../actions";
import { ChapterForm } from "../../../chapter-form";
import { ChapterPlayer } from "./chapter-player";
import { StarPicker } from "./star-picker";
import { AudioRecorder } from "@/components/audio-recorder";
import { Chess } from "chess.js";

export const metadata: Metadata = { title: "Açılış bölümü — Kare64" };
type Params = Promise<{ id: string; chapterId: string }>;

// 19.1 Açılış bölümü · 19.2 solda açılış/bölüm listesi, sağda anlatımlı oynatıcı
export default function ChapterPage({ params }: { params: Params }) {
  return (
    <div className="mx-auto max-w-7xl">
      <Suspense fallback={<Loading />}>
        <Chapter params={params} />
      </Suspense>
    </div>
  );
}

async function Chapter({ params }: { params: Params }) {
  const v = await getViewer([Role.ADMIN, Role.COACH, Role.STUDENT]);
  const staff = v.role !== Role.STUDENT;
  const { id, chapterId } = await params;
  const [opening, ch] = await Promise.all([findOpening(v.clubId, id), findChapter(v.clubId, chapterId)]); // kulüp kontrolü (kural 1)
  if (!opening || !ch || ch.openingId !== opening.id) notFound();

  // Kenar listesi: aynı seviyedeki açılışlar ve bölüm başlıkları (dbForClub → sadece bu kulüp)
  const db = await getClubDb();
  const openings = await db.opening.findMany({
    where: { level: opening.level },
    select: { id: true, name: true, color: true, chapters: { select: { id: true, title: true }, orderBy: [{ order: "asc" }, { createdAt: "asc" }] } },
    orderBy: { name: "asc" },
  });

  // 19.3 Öğrencinin bu seviyedeki Sına sonuçları (kenar listede ★ x/n)
  const results = staff
    ? []
    : await db.openingChapterResult.findMany({
        where: { userId: v.userId, chapterId: { in: openings.flatMap((o) => o.chapters.map((c) => c.id)) } },
        select: { chapterId: true, found: true, total: true },
      });
  const resultOf = new Map(results.map((r) => [r.chapterId, r]));
  const mine = resultOf.get(ch.id);

  const moves = ch.moves.split(" ").filter(Boolean);
  const stars = parseStars(ch.stars);
  const color = opening.color === "b" ? "b" : "w";
  // 19.4 Ses kaydı varsa İzle modunda o çalar (adres yetki kontrollü /dosya route'u)
  const audio = audioFor("acilis-ses", ch.id, ch.audioName, ch.audioMarks);
  const san = (() => {
    const chess = new Chess();
    return moves.map((u) => chess.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }).san);
  })();
  const comments = parseComments(ch.comments, moves.length);
  const num = openings.find((o) => o.id === opening.id)!.chapters.findIndex((c) => c.id === ch.id) + 1;

  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
      <aside className="order-2 lg:order-1 lg:sticky lg:top-4 lg:max-h-[calc(100vh-6rem)] lg:w-80 lg:shrink-0 lg:overflow-y-auto lg:pr-1">
        <Link href={`/acilislar?seviye=${opening.level}`} className="mb-3 inline-block text-sm text-zinc-500 hover:underline">← Açılışlar</Link>
        {(["w", "b"] as const).map((c) => {
          const list = openings.filter((o) => o.color === c);
          if (list.length === 0) return null;
          return (
            <section key={c} className="mb-5">
              <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">{c === "w" ? "Beyaz ile oynarken" : "Siyah ile oynarken"}</h2>
              <div className="flex flex-col gap-1.5">
                {list.map((o) => (
                  <details key={o.id} open={o.id === opening.id} className="group overflow-hidden rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
                    <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2 text-sm font-semibold [&::-webkit-details-marker]:hidden">
                      <span className="min-w-0 flex-1">{o.name}</span>
                      {o.chapters.length > 0 && <span className="text-xs font-normal text-zinc-400">{o.chapters.length}</span>}
                      <span className="text-zinc-400 transition group-open:rotate-90" aria-hidden>›</span>
                    </summary>
                    <ol className="border-t border-zinc-200 dark:border-zinc-800">
                      {o.chapters.length === 0 && <li className="px-3 py-2 text-xs text-zinc-400">Henüz bölüm yok.</li>}
                      {o.chapters.map((x, i) => (
                        <li key={x.id}>
                          <Link
                            href={`/acilislar/${o.id}/bolum/${x.id}`}
                            className={`block border-b border-zinc-100 px-3 py-2 text-sm last:border-0 dark:border-zinc-800 ${x.id === ch.id ? "bg-brand/10 font-medium text-brand" : "hover:bg-zinc-50 dark:hover:bg-zinc-800"}`}
                          >
                            {String(i + 1).padStart(2, "0")}. {x.title}
                            {resultOf.has(x.id) && (
                              <span className={`ml-1 whitespace-nowrap text-xs font-semibold ${resultOf.get(x.id)!.found === resultOf.get(x.id)!.total ? "text-amber-500" : "text-zinc-400"}`}>
                                ★ {resultOf.get(x.id)!.found}/{resultOf.get(x.id)!.total}
                              </span>
                            )}
                          </Link>
                        </li>
                      ))}
                      <li>
                        <Link href={`/acilislar/${o.id}`} className="block px-3 py-1.5 text-xs text-zinc-500 hover:underline">Açılış sayfası · varyant ağacı →</Link>
                      </li>
                    </ol>
                  </details>
                ))}
              </div>
            </section>
          );
        })}
      </aside>

      <div className="order-1 min-w-0 flex-1 lg:order-2">
        <h1 className="text-xl font-semibold">{String(num).padStart(2, "0")}. {ch.title}</h1>
        <p className="mb-4 text-sm text-zinc-500">
          {opening.name} · {isChapterKind(ch.kind) ? ChapterKindLabel[ch.kind] : ""} · {moves.length} hamle
        </p>
        {/* key: bölüm değişince oynatıcı baştan başlasın */}
        <ChapterPlayer
          key={ch.id + ch.stars + ch.audioMarks}
          moves={moves}
          comments={comments}
          color={color}
          stars={stars}
          onFinish={saveChapterResultAction.bind(null, ch.id)}
          best={mine ? { found: mine.found, total: mine.total } : null}
          audio={audio}
        />

        {staff && (
          <Section title="🎙 Ses kaydı" hint="Bölümü kendi sesinle anlat: kayıt sırasında hamleleri sen ilerletirsin, oynatırken tahta sesinle birlikte ilerler." className="mt-6">
            <AudioRecorder
              key={ch.audioMarks}
              moves={moves}
              texts={comments}
              color={color}
              hasAudio={!!audio}
              onSave={saveChapterAudioAction.bind(null, ch.id)}
              onDelete={deleteChapterAudioAction.bind(null, ch.id)}
            />
          </Section>
        )}
        {staff && (
          <Section title="★ Yıldızlı hamleler" hint="Öğrenci Sına modunda bu hamleleri kendisi bulur. Sadece öğrencinin renginin hamleleri seçilebilir." className="mt-6">
            <StarPicker key={ch.stars} chapterId={ch.id} san={san} color={color} initial={stars} />
          </Section>
        )}
        {staff && (
          <Section title="Bölümü düzenle" className="mt-6">
            <ChapterForm openingId={opening.id} chapter={{ id: ch.id, title: ch.title, kind: ch.kind, pgn: chapterToPgn(moves, comments) }} />
            <ActionForm
              action={deleteChapterAction.bind(null, opening.id, ch.id)}
              submitLabel="Bölümü sil"
              confirmText="Bölüm silinsin mi?"
              className="mt-4 flex"
              buttonClassName={dangerButtonClass}
            />
          </Section>
        )}
      </div>
    </div>
  );
}

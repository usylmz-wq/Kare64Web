// 16.4 Sunum modu (yan menüsüz tam ekran; (app) grubunun dışında → kendi yetki kontrolü var)
//   /sunum?bulmaca=<id>  tek bulmaca
//   /sunum?odev=<id>     bulmaca ödevinin bulmacaları sırayla
//   /sunum?fen=<FEN>     serbest pozisyon (anlatım için)
//   /sunum?ders=<id>     16.5 müfredat dersinin adımları (anlatım + soru)
//     &oturum=<lessonId>  23.7 ders oturumundan açıldıysa "Derse dön" ve konu geçişleri bu parametreyi korur

import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Chess } from "chess.js";
import { getViewer } from "@/lib/auth";
import { findAssignment } from "@/lib/assignments";
import { AssignmentType, Role, StepType } from "@/lib/constants";
import { findCourseLesson } from "@/lib/courses";
import { getPuzzle, themeLabel } from "@/lib/puzzles";
import { prisma } from "@/lib/tenant-db";
import { LessonFooter, LessonHeader, Presenter, type PresentItem } from "./presenter";

export const metadata: Metadata = { title: "Sunum — Kare64" };
type Search = Promise<{ bulmaca?: string; odev?: string; fen?: string; ders?: string; oturum?: string }>;

export default function PresentPage({ searchParams }: { searchParams: Search }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-zinc-950 p-8 text-zinc-400">Yükleniyor…</div>}>
      <Present searchParams={searchParams} />
    </Suspense>
  );
}

const toItem = (p: { id: string; fen: string; moves: string; source: string | null; rating: number; themes: { theme: string }[] }): PresentItem => ({
  id: p.id, fen: p.fen, moves: p.moves, source: p.source, rating: p.rating, themes: p.themes.map((t) => themeLabel(t.theme)),
});

async function Present({ searchParams }: { searchParams: Search }) {
  // Kural 6: yetki sunucuda. Öğrenci çözümü burada göremez.
  const v = await getViewer([Role.ADMIN, Role.COACH]);
  const sp = await searchParams;

  if (sp.bulmaca) {
    const p = await getPuzzle(v.clubId, sp.bulmaca); // ortak havuz + bu kulüp
    if (!p) notFound();
    return <Presenter items={[toItem(p)]} title="Bulmaca" backHref={`/bulmacalar/${p.id}`} />;
  }

  if (sp.odev) {
    const a = await findAssignment(v, sp.odev); // kulübe ve görünürlüğe göre kontrol
    if (!a || a.type !== AssignmentType.PUZZLES) notFound();
    // AssignmentPuzzle'da clubId yok → üst kayıt (ödev) yukarıda bu kulübe ait diye doğrulandı (kural 1)
    const rows = await prisma.assignmentPuzzle.findMany({
      where: { assignmentId: a.id },
      orderBy: { order: "asc" },
      select: { puzzle: { include: { themes: { select: { theme: true } } } } },
    });
    if (rows.length === 0) notFound();
    return <Presenter items={rows.map((r) => toItem(r.puzzle))} title={a.title} backHref={`/odevler/${a.id}`} />;
  }

  if (sp.ders) {
    const cl = await findCourseLesson(v.clubId, sp.ders); // course.clubId kontrolüyle (kural 1)
    if (!cl) notFound();
    // 18.2 Mini oyun bölümleri sunumda gösterilmez (öğrencinin kendi oynadığı bölümler)
    const steps = await prisma.courseStep.findMany({ where: { courseLessonId: cl.id, type: { in: [StepType.EXPLAIN, StepType.QUIZ] } }, orderBy: { order: "asc" } });
    const items: PresentItem[] = steps.map((s) => ({
      id: s.id, fen: s.fen, moves: s.moves, source: "course", rating: null, themes: [],
      explain: s.type !== StepType.QUIZ, title: s.title, text: s.text,
    }));
    // 23.7 Konu geçişi: müfredattaki sıraya göre önceki/sonraki konu (courseId yukarıda doğrulandı)
    const topics = await prisma.courseLesson.findMany({
      where: { courseId: cl.course.id },
      select: { id: true, title: true, _count: { select: { steps: { where: { type: { in: [StepType.EXPLAIN, StepType.QUIZ] } } } } } },
      orderBy: [{ order: "asc" }, { id: "asc" }],
    });
    const i = topics.findIndex((t) => t.id === cl.id);
    const session = sp.oturum && /^[a-z0-9]{10,40}$/.test(sp.oturum) ? sp.oturum : null;
    const href = (id: string) => `/sunum?ders=${id}${session ? `&oturum=${session}` : ""}`;
    const link = (t: (typeof topics)[number] | undefined) => (t ? { title: t.title, href: href(t.id), empty: t._count.steps === 0 } : null);
    const backHref = session ? `/dersler/${session}` : `/mufredat/ders/${cl.id}`;
    const backLabel = session ? "← Derse dön" : "← Çık";
    const lesson = { course: cl.course.title, topic: cl.title, index: i + 1, total: topics.length, prev: link(topics[i - 1]), next: link(topics[i + 1]) };
    // Bölümü olmayan konu: 404 yerine başlık + "içerik yok" + konu geçişi
    if (items.length === 0) {
      return (
        <div className="flex min-h-screen flex-col gap-4 bg-zinc-950 p-4 text-zinc-100">
          <LessonHeader lesson={lesson} backHref={backHref} backLabel={backLabel} />
          <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
            <p className="text-5xl" aria-hidden>📭</p>
            <p className="text-2xl font-semibold">Bu konuda henüz anlatım yok.</p>
            {cl.description && <p className="max-w-xl text-lg text-zinc-400">🎯 {cl.description}</p>}
            <Link href={`/mufredat/ders/${cl.id}`} className="rounded-lg border border-zinc-600 px-4 py-2 font-medium hover:bg-zinc-800">İçerik ekle</Link>
          </div>
          <LessonFooter lesson={lesson} />
        </div>
      );
    }
    return (
      <Presenter
        items={items}
        title={`${cl.course.title} · ${cl.title}`}
        goal={cl.description}
        backHref={backHref}
        backLabel={backLabel}
        lesson={lesson}
        mirrorLessonId={session ?? undefined}
      />
    );
  }

  if (sp.fen) {
    try {
      new Chess(sp.fen);
    } catch {
      return <Help error="Pozisyon (FEN) geçersiz." />;
    }
    return <Presenter items={[]} freeFen={sp.fen} title="Pozisyon" backHref="/analiz" />;
  }

  return <Help />;
}

function Help({ error }: { error?: string }) {
  return (
    <div className="min-h-screen bg-zinc-950 p-8 text-zinc-100">
      <div className="mx-auto max-w-xl">
        <h1 className="text-3xl font-semibold">📺 Sunum modu</h1>
        {error && <p className="mt-3 text-red-400">{error}</p>}
        <p className="mt-3 text-zinc-400">
          Bulmacayı akıllı tahtada sınıfa göstermek için bir bulmacanın ya da bulmaca ödevinin sayfasındaki
          <b className="text-zinc-200"> “📺 Sınıfta göster”</b> düğmesini kullan. Analiz tahtasındaki pozisyonu da buradan açabilirsin.
        </p>
        <div className="mt-6 flex gap-3">
          <Link href="/bulmacalar" className="rounded-lg bg-zinc-100 px-4 py-2 font-medium text-zinc-900">Bulmacalar</Link>
          <Link href="/odevler" className="rounded-lg border border-zinc-600 px-4 py-2 font-medium">Ödevler</Link>
          <Link href="/" className="rounded-lg border border-zinc-600 px-4 py-2 font-medium">Panel</Link>
        </div>
      </div>
    </div>
  );
}

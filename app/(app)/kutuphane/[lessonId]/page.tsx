import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getClubDb, getViewer } from "@/lib/auth";
import { Role, StepType } from "@/lib/constants";
import { findCourseLesson } from "@/lib/courses";
import { prisma } from "@/lib/tenant-db";
import { audioFor } from "@/lib/audio";
import { Loading, primaryButtonClass, secondaryButtonClass } from "../../ui";
import { LessonPlayer } from "../../mufredat/lesson-player";

export const metadata: Metadata = { title: "Eğitim kütüphanesi — Kare64" };
type Params = Promise<{ lessonId: string }>;

// 20.1 Kütüphanede ders: solda müfredatlar ve dersleri, sağda ders (salt okunur, ilerleme kaydı yok)
export default function LibraryLessonPage({ params }: { params: Params }) {
  return (
    <div className="mx-auto max-w-7xl">
      <Suspense fallback={<Loading />}>
        <Lesson params={params} />
      </Suspense>
    </div>
  );
}

async function Lesson({ params }: { params: Params }) {
  const v = await getViewer([Role.ADMIN, Role.COACH]);
  const { lessonId } = await params;
  const db = await getClubDb();
  const [lesson, courses] = await Promise.all([
    findCourseLesson(v.clubId, lessonId), // course.clubId kontrolü (kural 1)
    db.course.findMany({
      select: { id: true, title: true, lessons: { select: { id: true, title: true, _count: { select: { steps: true } } }, orderBy: [{ order: "asc" }, { id: "asc" }] } },
      orderBy: [{ order: "asc" }, { createdAt: "asc" }],
    }),
  ]);
  if (!lesson) notFound();
  // CourseStep'te clubId yok → ders yukarıda bu kulübe ait diye doğrulandı
  const rows = await prisma.courseStep.findMany({
    where: { courseLessonId: lesson.id },
    select: { id: true, type: true, title: true, text: true, fen: true, moves: true, data: true, audioName: true, audioMarks: true },
    orderBy: { order: "asc" },
  });
  const steps = rows.map(({ audioName, audioMarks, ...s }) => ({ ...s, audio: audioFor("ders-ses", s.id, audioName, audioMarks) }));

  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
      <aside className="order-2 lg:order-1 lg:sticky lg:top-4 lg:max-h-[calc(100vh-6rem)] lg:w-80 lg:shrink-0 lg:overflow-y-auto lg:pr-1">
        <Link href="/kutuphane" className="mb-3 inline-block text-sm text-zinc-500 hover:underline">← Eğitim kütüphanesi</Link>
        <div className="flex flex-col gap-1.5">
          {courses.map((c) => (
            <details key={c.id} open={c.id === lesson.course.id} className="group overflow-hidden rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
              <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2 text-sm font-semibold [&::-webkit-details-marker]:hidden">
                <span className="min-w-0 flex-1">{c.title}</span>
                <span className="text-xs font-normal text-zinc-400">{c.lessons.length}</span>
                <span className="text-zinc-400 transition group-open:rotate-90" aria-hidden>›</span>
              </summary>
              <ol className="border-t border-zinc-200 dark:border-zinc-800">
                {c.lessons.length === 0 && <li className="px-3 py-2 text-xs text-zinc-400">Henüz ders yok.</li>}
                {c.lessons.map((l) => (
                  <li key={l.id}>
                    <Link
                      href={`/kutuphane/${l.id}`}
                      className={`flex items-center gap-2 border-b border-zinc-100 px-3 py-2 text-sm last:border-0 dark:border-zinc-800 ${l.id === lesson.id ? "bg-brand/10 font-medium text-brand" : "hover:bg-zinc-50 dark:hover:bg-zinc-800"} ${l._count.steps === 0 ? "text-zinc-400" : ""}`}
                    >
                      <span className="text-[10px] font-semibold uppercase tracking-wide text-zinc-400">Ders</span>
                      <span className="min-w-0 flex-1">{l.title}</span>
                      {l._count.steps > 0 && <span className="text-xs text-zinc-400">{l._count.steps}</span>}
                    </Link>
                  </li>
                ))}
              </ol>
            </details>
          ))}
        </div>
      </aside>

      <div className="order-1 min-w-0 flex-1 lg:order-2">
        <p className="mb-3 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-sm text-sky-800 dark:border-sky-900 dark:bg-sky-950/40 dark:text-sky-300">
          ⓘ Bu sayfa salt okunurdur: açtığın içerik ödev olarak gitmez ve ilerleme kaydı tutulmaz.
        </p>
        <div className="mb-4 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-xs font-semibold uppercase tracking-wide text-zinc-400">{lesson.course.title}</p>
          <h1 className="text-xl font-semibold">{lesson.title}</h1>
          {lesson.description && (
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-300"><span aria-hidden>🎯</span> <span className="font-medium">Hedef:</span> {lesson.description}</p>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            {steps.some((s) => s.type === StepType.EXPLAIN || s.type === StepType.QUIZ) && (
              <Link href={`/sunum?ders=${lesson.id}`} className={primaryButtonClass}>📺 Derste anlat</Link>
            )}
            <Link href={`/mufredat/ders/${lesson.id}`} className={secondaryButtonClass}>✏️ Düzenle / ödev ver</Link>
          </div>
        </div>
        {steps.length === 0 ? (
          <p className="text-sm text-zinc-500">Bu derste henüz bölüm yok. “Düzenle” ile bölüm ekleyebilirsin.</p>
        ) : (
          <LessonPlayer key={lesson.id} compact title={lesson.title} steps={steps} doneIds={[]} preview backHref="/kutuphane" />
        )}
      </div>
    </div>
  );
}

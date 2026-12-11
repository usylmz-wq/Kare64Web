import type { groupLessonStatus } from "@/lib/group-courses";
import { WEEKLY_REPEAT } from "@/lib/groups";
import { StartLessonDialog } from "./start-dialog";

type Status = Awaited<ReturnType<typeof groupLessonStatus>>;

// Yeşil dolu daire + tik (son işlenen)
function DoneIcon() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden className="size-5 shrink-0">
      <circle cx="10" cy="10" r="9" className="fill-green-500" />
      <path d="M6 10.5l2.6 2.6L14.2 7.4" fill="none" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
// Mavi çerçeveli daire + oynat (sıradaki konu)
function NextIcon() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden className="size-5 shrink-0">
      <circle cx="10" cy="10" r="8.2" fill="none" className="stroke-sky-500" strokeWidth="1.8" />
      <path d="M8.3 6.8v6.4l5-3.2z" className="fill-sky-500" />
    </svg>
  );
}

// 23.2 Sınıf sayfası: ders durumu (son işlenen, sıradaki konu, ilerleme) + Ders başlat
export function LessonStatus({ groupId, status }: { groupId: string; status: Status }) {
  const { primary, last, next } = status;
  const total = primary?.topics.length ?? 0;
  return (
    <section className="mb-6 flex flex-wrap items-center justify-between gap-5 rounded-xl border border-zinc-300 bg-white px-5 py-5 dark:border-zinc-700 dark:bg-zinc-900">
      <div className="min-w-0 flex-1">
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-zinc-900 dark:text-white">Ders durumu</h2>
        {primary ? (
          <div className="flex flex-col gap-1.5 text-[15px]">
            <p className="flex items-start gap-2">
              <DoneIcon />
              <span>
                Son işlenen: <b>{last?.title ?? "henüz yok"}</b>
                {last && last.course !== primary.title && <span className="text-sm text-zinc-500"> ({last.course})</span>}
              </span>
            </p>
            <p className="flex items-start gap-2">
              <NextIcon />
              <span>Sıradaki konu: <b>{next?.title ?? "müfredat bitti 🎉"}</b></span>
            </p>
            <div className="mt-2 flex items-center gap-3">
              <div className="h-2.5 w-full max-w-88 overflow-hidden rounded-full bg-zinc-300 dark:bg-zinc-600">
                <div className="h-full rounded-full bg-green-500" style={{ width: `${total ? Math.round((primary.done / total) * 100) : 0}%` }} />
              </div>
              <span className="shrink-0 text-sm tabular-nums">{primary.done} / {total} konu</span>
            </div>
          </div>
        ) : (
          <p className="text-sm text-zinc-500">Bu sınıfa müfredat atanmamış; ders yine başlatılabilir ama ilerleme izlenmez.</p>
        )}
      </div>
      <StartLessonDialog groupId={groupId} weeks={WEEKLY_REPEAT} />
    </section>
  );
}

import Link from "next/link";
import type { groupLessonStatus } from "@/lib/group-courses";
import { formatDate } from "@/lib/time";
import { ActionForm } from "../../action-form";
import { Field, Section, inputClass, primaryButtonClass } from "../../ui";
import { startLessonAction } from "../actions";

type Status = Awaited<ReturnType<typeof groupLessonStatus>>;
const MARK = { done: "✓", last: "●", planned: "◷" } as const;

// 23.2 Sınıf sayfası: müfredatta nerede kaldık + dersi şimdi başlat
export function LessonStatus({ groupId, status, tz, isAdmin }: { groupId: string; status: Status; tz: string; isAdmin: boolean }) {
  const { statuses, primary, last, next } = status;
  return (
    <Section title="Ders durumu">
      {primary ? (
        <div className="mb-4 grid gap-3 sm:grid-cols-3">
          <Info label="Son işlenen">{last ? <>{last.title}<span className="block text-xs text-zinc-500">{last.course} · {formatDate(last.at, tz)}</span></> : <span className="text-zinc-400">henüz yok</span>}</Info>
          <Info label="Sıradaki konu">{next ? next.title : <span className="text-zinc-400">müfredat bitti 🎉</span>}</Info>
          <Info label={primary.title}>
            <span className="tabular-nums">{primary.done} / {primary.topics.length} ders</span>
            <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
              <span className="block h-full bg-brand" style={{ width: `${primary.topics.length ? Math.round((primary.done / primary.topics.length) * 100) : 0}%` }} />
            </span>
          </Info>
        </div>
      ) : (
        <p className="mb-4 text-sm text-zinc-500">
          Bu sınıfa müfredat atanmamış; ders yine başlatılabilir ama ilerleme izlenmez.
          {isAdmin && <> Aşağıdaki <b>Müfredatlar</b> bölümünden ata.</>}
        </p>
      )}

      <ActionForm action={startLessonAction.bind(null, groupId)} submitLabel="▶ Dersi şimdi başlat" pendingLabel="Başlatılıyor…" buttonClassName={primaryButtonClass} className="grid gap-3 sm:grid-cols-[1fr_8rem]">
        <Field label="Konu" hint="✓ işlendi · ● son işlenen · ◷ programda">
          <select name="courseLessonId" defaultValue={next?.id ?? ""} className={inputClass}>
            <option value="">— Konusuz ders —</option>
            {statuses.map((c) => (
              <optgroup key={c.courseId} label={`${c.isPrimary ? "★ " : ""}${c.title}`}>
                {c.topics.map((t, i) => (
                  <option key={t.id} value={t.id}>{i + 1}. {t.title}{t.mark ? `  ${MARK[t.mark]}` : ""}</option>
                ))}
              </optgroup>
            ))}
          </select>
        </Field>
        <Field label="Süre (dk)"><input name="durationMin" type="number" min={15} max={480} defaultValue={90} className={inputClass} /></Field>
        <label className="flex flex-wrap items-center gap-2 text-sm sm:col-span-2">
          <input type="checkbox" name="weekly" className="size-4" />
          Bu gün ve saatte sonraki
          <input name="weeks" type="number" min={1} max={52} defaultValue={12} className="w-16 rounded-md border border-zinc-300 bg-white px-2 py-1 text-sm dark:border-zinc-700 dark:bg-zinc-900" aria-label="Hafta sayısı" />
          haftaya da ders ekle
        </label>
        <p className="text-xs text-zinc-500 sm:col-span-2">
          Sınıfın şu sıralar programda bir dersi varsa yenisi açılmaz, o ders açılır. Tüm konular: <Link href={`/ders-ilerlemesi?sinif=${groupId}`} className="underline">ders ilerlemesi</Link>.
        </p>
      </ActionForm>
    </Section>
  );
}

function Info({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="rounded-lg bg-zinc-100 p-3 text-sm dark:bg-zinc-800/60">
      <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-zinc-500">{label}</span>
      <span className="font-medium">{children}</span>
    </div>
  );
}

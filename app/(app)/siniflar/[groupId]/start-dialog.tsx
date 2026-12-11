"use client";

// 23.2 "Ders başlat" penceresi: bugün başlangıç–bitiş saati, bir defalık ya da her hafta bu saatte
import { useRef, useState } from "react";
import { ActionForm } from "../../action-form";
import { startLessonAction } from "../actions";

const WEEKDAY = ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"];
const hhmm = (d: Date) => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
const field = "w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900";

export function StartLessonDialog({ groupId, weeks }: { groupId: string; weeks: number }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [times, setTimes] = useState<{ start: string; end: string; day: string } | null>(null);

  const open = () => {
    const now = new Date();
    setTimes({ start: hhmm(now), end: hhmm(new Date(now.getTime() + 90 * 60_000)), day: WEEKDAY[now.getDay()] });
    ref.current?.showModal();
  };

  return (
    <>
      <button type="button" onClick={open} className="inline-flex shrink-0 items-center gap-2.5 rounded-lg border border-green-400 bg-green-600 px-5 py-3 text-base font-medium text-white shadow-sm transition hover:bg-green-700">
        <svg viewBox="0 0 20 20" aria-hidden className="size-5">
          <circle cx="10" cy="10" r="8.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
          <path d="M8.3 6.8v6.4l5-3.2z" fill="currentColor" />
        </svg>
        Ders başlat
      </button>
      <dialog ref={ref} className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-xl border border-zinc-200 bg-white p-0 text-zinc-900 shadow-2xl backdrop:bg-black/50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100">
        <div className="flex items-center justify-between border-b border-zinc-200 px-4 py-3 dark:border-zinc-800">
          <h2 className="text-sm font-semibold">Ders başlat</h2>
          <button type="button" onClick={() => ref.current?.close()} aria-label="Kapat" className="text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100">✕</button>
        </div>
        {times && (
          <ActionForm action={startLessonAction.bind(null, groupId)} submitLabel="▶ Dersi başlat" pendingLabel="Başlatılıyor…"
            buttonClassName="rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-50"
            className="flex flex-col gap-4 p-4">
            <div className="grid grid-cols-2 gap-3">
              <label className="text-sm font-medium">Başlangıç saati<input name="start" type="time" required defaultValue={times.start} className={`${field} mt-1`} /></label>
              <label className="text-sm font-medium">Bitiş saati<input name="end" type="time" required defaultValue={times.end} className={`${field} mt-1`} /></label>
            </div>
            <fieldset className="flex flex-col gap-2 text-sm">
              <legend className="mb-1 font-medium">Tekrar</legend>
              <label className="flex items-center gap-2"><input type="radio" name="repeat" value="once" defaultChecked className="size-4" /> Bir defalık ders (sadece bugün)</label>
              <label className="flex items-center gap-2"><input type="radio" name="repeat" value="weekly" className="size-4" /> 🔁 Her hafta {times.day} günü bu saatte</label>
              <p className="text-xs text-zinc-500">Her hafta seçersen sonraki {weeks} hafta ders programına eklenir. Konuyu ders ekranında seçersin; sıradaki konu hazır gelir.</p>
            </fieldset>
          </ActionForm>
        )}
      </dialog>
    </>
  );
}

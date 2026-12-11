import Link from "next/link";
import { MAX_CAPACITY } from "@/lib/groups";
import { ActionForm } from "../action-form";
import { Field, inputClass } from "../ui";
import { createGroupAction } from "./actions";

// 23.1 "Sınıf ekle" paneli (yönetici): üstte başlık + kapat, iki satır alan, altta çizgi ve sağa yaslı İptal / Kaydet.
// Açıklama burada sorulmaz; sınıf sayfasındaki "Sınıfı düzenle" bölümünden eklenir.
export function CreateGroupForm({
  coaches,
  courses,
  levels,
}: {
  coaches: { id: string; name: string }[];
  courses: { id: string; title: string }[];
  levels: string[];
}) {
  return (
    <section className="mb-5 overflow-hidden rounded-xl border border-sky-500/70 bg-white shadow-sm dark:bg-zinc-900">
      <div className="flex items-center justify-between border-b border-zinc-200 bg-zinc-50 px-4 py-2.5 dark:border-zinc-800 dark:bg-zinc-800/60">
        <h2 className="text-sm font-semibold">Sınıf ekle</h2>
        <Link href="/siniflar" aria-label="Kapat" className="rounded p-1 text-zinc-500 hover:bg-zinc-200 hover:text-zinc-900 dark:hover:bg-zinc-700 dark:hover:text-zinc-100">✕</Link>
      </div>
      <ActionForm
        action={createGroupAction}
        submitLabel="Kaydet"
        resetOnSuccess
        className="grid gap-x-4 gap-y-3 p-4 sm:grid-cols-6"
        buttonClassName="rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-50"
        footerClassName="col-span-full mt-1 flex flex-wrap items-center justify-end gap-2 border-t border-zinc-200 pt-3 dark:border-zinc-800 [&>p]:order-first [&>p]:mr-auto"
        secondary={<Link href="/siniflar" className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800">İptal</Link>}
      >
        <Field label="Sınıf" className="sm:col-span-3">
          <input name="name" required maxLength={200} placeholder="Ör. Başlangıç Cumartesi 10.00" className={inputClass} />
        </Field>
        <Field label="Seviye" className="sm:col-span-1">
          <input name="level" list="level-options" placeholder="Seviye" className={inputClass} />
          <datalist id="level-options">{levels.map((l) => <option key={l} value={l} />)}</datalist>
        </Field>
        <Field label="Kapasite" className="sm:col-span-2">
          <input name="capacity" type="number" min={1} max={MAX_CAPACITY} placeholder="Sınırsız" className={inputClass} />
        </Field>
        <Field label="Eğitmen" className="sm:col-span-2">
          <select name="coachId" defaultValue="" className={inputClass}>
            <option value="">Atanmadı</option>
            {coaches.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </Field>
        <Field label="Ders programı" className="sm:col-span-3">
          <select name="primaryCourseId" defaultValue="" className={inputClass}>
            <option value="">Müfredat yok</option>
            {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
        </Field>
        <Field label="Durum" className="sm:col-span-1">
          <select name="status" defaultValue="active" className={inputClass}>
            <option value="active">Aktif</option>
            <option value="passive">Pasif</option>
          </select>
        </Field>
      </ActionForm>
    </section>
  );
}

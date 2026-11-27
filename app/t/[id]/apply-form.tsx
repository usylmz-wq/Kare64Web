"use client";
import { useActionState, useState } from "react";
import Link from "next/link";
import { applyAction, type ApplyState } from "./actions";

const input = "w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 dark:border-zinc-700 dark:bg-zinc-950";

export function ApplyForm({ tournamentId }: { tournamentId: string }) {
  const [state, action, pending] = useActionState<ApplyState, FormData>(applyAction.bind(null, tournamentId), {});
  const [startedAt] = useState(() => Date.now());
  if (state.success) {
    return <p className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center font-medium text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">✓ {state.success}</p>;
  }
  return (
    <form action={action} className="grid gap-4 rounded-2xl border border-zinc-200 bg-white p-6 sm:grid-cols-2 dark:border-zinc-800 dark:bg-zinc-900">
      <input type="hidden" name="startedAt" value={startedAt} />
      <div aria-hidden className="absolute left-[-9999px]"><input name="website" tabIndex={-1} autoComplete="off" /></div>
      <label className="flex flex-col gap-1.5 text-sm font-medium">Oyuncunun adı soyadı *<input name="name" required className={input} /></label>
      <label className="flex flex-col gap-1.5 text-sm font-medium">Doğum yılı *<input name="birthYear" type="number" min={1920} required className={input} /></label>
      <label className="flex flex-col gap-1.5 text-sm font-medium">Kulübü / okulu<input name="clubName" className={input} /></label>
      <label className="flex flex-col gap-1.5 text-sm font-medium">UKD puanı (varsa)<input name="ukdRating" type="number" min={0} max={3000} className={input} /></label>
      <label className="flex flex-col gap-1.5 text-sm font-medium">Veli adı soyadı <span className="font-normal text-zinc-500">(18 yaş altı için zorunlu)</span><input name="parentName" className={input} /></label>
      <label className="flex flex-col gap-1.5 text-sm font-medium">Telefon *<input name="phone" type="tel" required placeholder="05xx xxx xx xx" className={input} /></label>
      <label className="flex flex-col gap-1.5 text-sm font-medium sm:col-span-2">E-posta<input name="email" type="email" className={input} /></label>
      <label className="flex items-start gap-2.5 text-sm text-zinc-600 sm:col-span-2 dark:text-zinc-400">
        <input type="checkbox" name="kvkk" required className="mt-0.5 size-4 accent-emerald-600" />
        <span><Link href="/kvkk" target="_blank" className="underline">Aydınlatma metnini</Link> okudum. Oyuncu 18 yaşından küçükse velisi olarak, verilerin turnuva kaydı ve sonuçların yayınlanması amacıyla işlenmesine onay veriyorum.</span>
      </label>
      <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
        <button disabled={pending} className="rounded-xl bg-emerald-600 px-6 py-3 font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60">{pending ? "Gönderiliyor…" : "Kayıt başvurusu yap"}</button>
        <p aria-live="polite" className="text-sm text-red-600">{state.error}</p>
      </div>
    </form>
  );
}

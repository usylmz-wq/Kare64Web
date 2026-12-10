"use client";
// Demo talep formu (herkese açık). Görünmez "website" alanı bot tuzağı, startedAt hızlı-bot kontrolü.
import { useActionState, useEffect, useState } from "react";
import Link from "next/link";
import { submitDemoAction, type DemoState } from "./actions";

const input = "w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 dark:border-zinc-700 dark:bg-zinc-950";

export function DemoForm() {
  const [state, action, pending] = useActionState<DemoState, FormData>(submitDemoAction, {});
  // Açılış zamanı tarayıcıda alınır (sayfa önceden derlendiği için render sırasında alınamaz)
  const [startedAt, setStartedAt] = useState(0);
  useEffect(() => setStartedAt(Date.now()), []);

  if (state.success) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-8 text-center dark:border-emerald-900 dark:bg-emerald-950/40">
        <p className="text-4xl" aria-hidden>♞</p>
        <p className="mt-3 text-lg font-semibold">{state.success}</p>
      </div>
    );
  }
  return (
    <form action={action} className="grid gap-4 rounded-2xl border border-zinc-200 bg-white p-6 shadow-xl shadow-zinc-900/5 sm:grid-cols-2 sm:p-8 dark:border-zinc-800 dark:bg-zinc-900">
      <input type="hidden" name="startedAt" value={startedAt} />
      {/* Bot tuzağı: ekran okuyucu ve klavyeden de gizli */}
      <div aria-hidden className="absolute left-[-9999px]"><input name="website" tabIndex={-1} autoComplete="off" /></div>
      <label className="flex flex-col gap-1.5 text-sm font-medium">Kulüp / okul adı *<input name="clubName" required className={input} /></label>
      <label className="flex flex-col gap-1.5 text-sm font-medium">Adınız soyadınız *<input name="contactName" required autoComplete="name" className={input} /></label>
      <label className="flex flex-col gap-1.5 text-sm font-medium">Telefon<input name="phone" type="tel" autoComplete="tel" placeholder="05xx xxx xx xx" className={input} /></label>
      <label className="flex flex-col gap-1.5 text-sm font-medium">E-posta<input name="email" type="email" autoComplete="email" className={input} /></label>
      <label className="flex flex-col gap-1.5 text-sm font-medium">Şehir<input name="city" className={input} /></label>
      <label className="flex flex-col gap-1.5 text-sm font-medium">Yaklaşık öğrenci sayısı<input name="studentCount" type="number" min={0} className={input} /></label>
      <label className="flex flex-col gap-1.5 text-sm font-medium sm:col-span-2">Mesajınız<textarea name="message" rows={3} placeholder="Kulübünüzden ve ihtiyaçlarınızdan kısaca bahsedin" className={input} /></label>
      <label className="flex items-start gap-2.5 text-sm text-zinc-600 sm:col-span-2 dark:text-zinc-400">
        <input type="checkbox" name="kvkk" required className="mt-0.5 size-4 accent-emerald-600" />
        <span><Link href="/kvkk" target="_blank" className="underline">Aydınlatma metnini</Link> okudum; bilgilerimin bu talep için benimle iletişime geçilmesi amacıyla işlenmesini onaylıyorum.</span>
      </label>
      <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
        <button disabled={pending} className="rounded-xl bg-emerald-600 px-6 py-3 font-semibold text-white shadow-lg shadow-emerald-600/20 transition hover:bg-emerald-700 disabled:opacity-60">
          {pending ? "Gönderiliyor…" : "Demo talebini gönder"}
        </button>
        <p aria-live="polite" className="text-sm text-red-600">{state.error}</p>
      </div>
    </form>
  );
}

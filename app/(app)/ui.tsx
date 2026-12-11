// Uygulama sayfalarında ortak kullanılan küçük arayüz parçaları
import type { ReactNode } from "react";
import Link from "next/link";

export const secondaryButtonClass =
  "rounded-lg border border-zinc-300 px-3 py-1.5 text-sm font-medium hover:bg-zinc-100 disabled:opacity-60 dark:border-zinc-700 dark:hover:bg-zinc-900";
export const dangerButtonClass =
  "rounded-lg border border-red-300 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-60 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950";

export function PageTitle({ title, sub, back, action }: { title: string; sub?: ReactNode; back?: [string, string]; action?: ReactNode }) {
  return (
    <div className="mb-6">
      {back && <Link href={back[0]} className="text-sm text-zinc-500 hover:underline print:hidden">← {back[1]}</Link>}
      <div className={`flex flex-wrap items-end justify-between gap-3 ${back ? "mt-3" : ""}`}>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
          {sub && <p className="mt-1 text-sm text-zinc-500">{sub}</p>}
        </div>
        {action}
      </div>
    </div>
  );
}

export function Section({ title, hint, children, className = "" }: { title?: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`mt-6 rounded-xl border border-zinc-200 bg-white shadow-sm dark:bg-zinc-900 p-5 dark:border-zinc-800 ${className}`}>
      {title && <h2 className="font-semibold">{title}</h2>}
      {hint && <p className="mt-1 text-sm text-zinc-500">{hint}</p>}
      <div className={title || hint ? "mt-3" : ""}>{children}</div>
    </section>
  );
}

export function Loading() {
  return <p className="text-zinc-500">Yükleniyor…</p>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="text-sm text-zinc-500">{children}</p>;
}

export const inputClass =
  "w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 dark:border-zinc-700 dark:bg-zinc-900";

export const primaryButtonClass =
  "rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:brightness-110 disabled:opacity-60";

export function Field({ label, hint, children, className = "" }: { label: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <label className={`flex flex-col gap-1.5 ${className}`}>
      <span className="text-sm font-medium">{label}</span>
      {children}
      {hint && <span className="text-xs text-zinc-500">{hint}</span>}
    </label>
  );
}

export function FormMessage({ error, success }: { error?: string; success?: string }) {
  return (
    <p aria-live="polite" className="min-h-5 text-sm empty:absolute">
      {error && <span className="text-red-600 dark:text-red-400">{error}</span>}
      {success && <span className="text-green-700 dark:text-green-400">{success}</span>}
    </p>
  );
}

export function StatusBadge({ active }: { active: boolean }) {
  return active ? (
    <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-800 dark:bg-green-900/40 dark:text-green-300">
      Aktif
    </span>
  ) : (
    <span className="rounded-full bg-zinc-200 px-2 py-0.5 text-xs font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
      Pasif
    </span>
  );
}

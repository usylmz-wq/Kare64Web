// Ana sayfa (dashboard) ortak parçaları: antrenör (16.1) ve yönetici (16.2) panelleri aynı düzeni kullanır.
// Grafikler düz HTML/CSS (paket yok).

import type { ReactNode } from "react";
import Link from "next/link";
import { Icon } from "./icons";

export type IconName = Parameters<typeof Icon>[0]["name"];
export type QuickAction = { href: string; title: string; sub: string; icon: IconName; color: string };

export const DAY_SHORT = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];

// Renkli hızlı işlem kartları. color: Tailwind sınıfı tam yazılmalı (dinamik birleştirme derlemede görünmez)
export function QuickActions({ actions }: { actions: QuickAction[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {actions.map((a) => (
        <Link
          key={a.href}
          href={a.href}
          className="flex items-center gap-3 rounded-xl border border-zinc-200 bg-white shadow-sm dark:bg-zinc-900 p-3 transition hover:-translate-y-0.5 hover:border-zinc-400 hover:shadow-sm dark:border-zinc-800 dark:hover:border-zinc-600"
        >
          <span className={`grid size-10 shrink-0 place-items-center rounded-lg text-white ${a.color}`}>
            <Icon name={a.icon} />
          </span>
          <span className="min-w-0">
            <span className="block truncate font-semibold">{a.title}</span>
            <span className="block truncate text-xs text-zinc-500">{a.sub}</span>
          </span>
        </Link>
      ))}
    </div>
  );
}

export function Stat({ icon, tint, label, value, href }: { icon: IconName; tint: string; label: string; value: number | string; href?: string }) {
  const body = (
    <>
      <span className={`grid size-11 shrink-0 place-items-center rounded-lg ${tint}`}>
        <Icon name={icon} className="size-6" />
      </span>
      <span>
        <span className="block text-3xl font-semibold tabular-nums leading-none">{value}</span>
        <span className="mt-1 block text-xs font-medium uppercase tracking-wide text-zinc-500">{label}</span>
      </span>
    </>
  );
  const cls = "flex items-center gap-4 rounded-xl border border-zinc-200 bg-white shadow-sm dark:bg-zinc-900 p-4 dark:border-zinc-800";
  return href ? (
    <Link href={href} className={`${cls} transition hover:border-zinc-400 dark:hover:border-zinc-600`}>{body}</Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

export function Panel({ title, more, children }: { title: string; more?: [string, string]; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-zinc-200 bg-white shadow-sm dark:bg-zinc-900 p-4 dark:border-zinc-800">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-semibold">{title}</h2>
        {more && <Link href={more[0]} className="text-sm text-zinc-500 hover:underline">{more[1]}</Link>}
      </div>
      {children}
    </section>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="py-6 text-center text-sm text-zinc-500">{children}</p>;
}

// Satır kartı (bugünkü dersler, ödevler…): tıklanabilir, sağda küçük etiket
export function RowLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="flex items-center gap-3 rounded-lg border border-zinc-200 p-3 transition hover:border-zinc-400 dark:border-zinc-800 dark:hover:border-zinc-600">
      {children}
    </Link>
  );
}

export function Badge({ ok, children }: { ok: boolean; children: ReactNode }) {
  return (
    <span className={`shrink-0 rounded-md px-2 py-1 text-xs font-medium ${ok ? "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300" : "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300"}`}>
      {children}
    </span>
  );
}

// Günlük ders sayısı: dikey çubuklar (sayım verisi için çizgiden daha okunur). Bugün vurgulu.
export function WeekBars({ days }: { days: { label: string; today: boolean; count: number }[] }) {
  const max = Math.max(1, ...days.map((d) => d.count));
  return (
    <div className="flex h-44 items-end gap-2" role="img" aria-label={days.map((d) => `${d.label} ${d.count} ders`).join(", ")}>
      {days.map((d) => (
        <div key={d.label} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
          <span className="text-xs tabular-nums text-zinc-500">{d.count || ""}</span>
          <div
            className={`w-full max-w-10 rounded-t-md ${d.today ? "bg-brand" : "bg-brand/30"}`}
            style={{ height: `${(d.count / max) * 80}%`, minHeight: 3 }}
          />
          <span className={`text-xs ${d.today ? "font-semibold" : "text-zinc-500"}`}>{d.label}</span>
        </div>
      ))}
    </div>
  );
}

// Yatay çubuklar (sınıf başına öğrenci vb.), sayı çubuğun yanında.
// max verilirse çubuk ona göre (ör. yüzde için 100), unit sayının sonuna eklenir (ör. "%")
export function HBars({ rows, color = "bg-brand", max: fixedMax, unit = "" }: { rows: { name: string; count: number; href: string; sub?: string }[]; color?: string; max?: number; unit?: string }) {
  const max = fixedMax ?? Math.max(1, ...rows.map((r) => r.count));
  return (
    <ul className="flex flex-col gap-2.5">
      {rows.map((r) => (
        <li key={r.href}>
          <Link href={r.href} className="group block">
            <span className="flex justify-between gap-2 text-sm">
              <span className="truncate group-hover:underline">
                {r.name}
                {r.sub && <span className="text-zinc-500"> · {r.sub}</span>}
              </span>
              <span className="tabular-nums text-zinc-500">{unit === "%" ? `%${r.count}` : r.count}</span>
            </span>
            <span className="mt-1 block h-2 rounded-full bg-zinc-100 dark:bg-zinc-800">
              <span className={`block h-full rounded-full ${color}`} style={{ width: `${(r.count / max) * 100}%` }} />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

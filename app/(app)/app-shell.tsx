"use client";
// Uygulama iskeleti: solda menü, üstte kulüp adı + kullanıcı menüsü.
// Mobilde (md altı) menü gizli; ☰ ile soldan açılan çekmece olur.
// Bu bileşen sadece GÖRÜNÜM; hangi bağlantıların gösterileceğine sunucu (layout) karar verir.

import { useState, type CSSProperties, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { NavSection } from "@/lib/navigation";
import { logout } from "../giris/actions";
import { Icon } from "./icons";
import { ThemeToggle } from "@/components/theme-toggle";

type ShellProps = {
  sections: NavSection[];
  club: { name: string; logoUrl: string | null; primaryColor: string } | null;
  /** 17.1 Ana renk (kulübün rengi, lib/brand.ts) → CSS değişkeni --brand */
  brand: string;
  user: { name: string; username: string; roleLabel: string | null; isSuperAdmin: boolean };
  canSwitchClub: boolean;
  bell?: ReactNode;
  children: ReactNode;
};

export function AppShell({ sections, club, brand, user, canSwitchClub, bell, children }: ShellProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();

  return (
    <div className="flex min-h-full flex-1" style={{ "--brand": brand } as CSSProperties}>
      {/* Mobil: menü açıkken arkaplanı karart, tıklayınca kapat */}
      {menuOpen && (
        <button
          aria-label="Menüyü kapat"
          onClick={() => setMenuOpen(false)}
          className="fixed inset-0 z-30 bg-black/40 md:hidden"
        />
      )}

      {/* Yan menü */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 print:hidden flex-col border-r border-zinc-200 bg-white transition-transform dark:border-zinc-800 dark:bg-zinc-950 md:sticky md:top-0 md:h-dvh md:translate-x-0 ${
          menuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-14 items-center justify-between gap-2 border-b border-zinc-200 px-4 dark:border-zinc-800">
          <Link href="/" className="flex items-center gap-2 font-semibold" onClick={() => setMenuOpen(false)}>
            <span className="grid size-8 grid-cols-2 overflow-hidden rounded-lg bg-white shadow-sm ring-2 ring-brand">
              <span className="bg-brand" />
              <span />
              <span />
              <span className="bg-brand" />
            </span>
            <span className="text-lg tracking-tight">Kare<span className="text-brand">64</span></span>
          </Link>
          <button
            aria-label="Menüyü kapat"
            onClick={() => setMenuOpen(false)}
            className="rounded-md p-1.5 text-zinc-500 hover:bg-zinc-100 md:hidden dark:hover:bg-zinc-900"
          >
            <Icon name="close" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3">
          {sections.map((section, i) => (
            <div key={i} className="mb-5">
              {section.title && (
                <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                  {section.title}
                </p>
              )}
              <ul className="flex flex-col gap-0.5">
                {section.items.map((item) => {
                  // En uzun eşleşen bağlantı etkin (ör. /mufredat/atama açıkken "Müfredat" değil "Müfredat atama")
                  const matches = (h: string) => (h === "/" ? pathname === "/" : pathname === h || pathname.startsWith(h + "/"));
                  const active = matches(item.href) && !sections.some((sec) => sec.items.some((o) => o.href.length > item.href.length && o.href.startsWith(item.href) && matches(o.href)));
                  if (item.soon) {
                    return (
                      <li key={item.href}>
                        <span className="flex cursor-not-allowed items-center gap-3 rounded-lg px-3 py-2 text-sm text-zinc-400 dark:text-zinc-600">
                          <Icon name={item.icon} />
                          <span className="flex-1">{item.label}</span>
                          <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] font-medium dark:bg-zinc-900">
                            Yakında
                          </span>
                        </span>
                      </li>
                    );
                  }
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={() => setMenuOpen(false)}
                        aria-current={active ? "page" : undefined}
                        className={`group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                          active
                            ? "bg-brand/10 text-brand dark:bg-brand/20 dark:text-zinc-50"
                            : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100"
                        }`}
                      >
                        {active && <span className="absolute inset-y-1.5 left-0 w-1 rounded-r-full bg-brand" aria-hidden />}
                        <Icon name={item.icon} className={`size-5 ${active ? "text-brand" : "text-zinc-400 group-hover:text-zinc-600 dark:group-hover:text-zinc-300"}`} />
                        {item.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
      </aside>

      {/* Sağ taraf: üst bar + sayfa içeriği */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-14 print:hidden items-center gap-3 border-b border-zinc-200 bg-white/90 px-4 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/90">
          <button
            aria-label="Menüyü aç"
            onClick={() => setMenuOpen(true)}
            className="-ml-1 rounded-md p-1.5 text-zinc-600 hover:bg-zinc-100 md:hidden dark:text-zinc-300 dark:hover:bg-zinc-900"
          >
            <Icon name="menu" />
          </button>

          {/* Kulüp adı + logo (logo yoksa baş harfler, kulüp renginde) */}
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            {club ? (
              <>
                {club.logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- kulüp logoları dış adres olabilir
                  <img src={club.logoUrl} alt="" className="size-8 rounded-md object-cover" />
                ) : (
                  <span
                    className="grid size-8 shrink-0 place-items-center rounded-md text-xs font-semibold text-white"
                    style={{ backgroundColor: brand }}
                  >
                    {initials(club.name)}
                  </span>
                )}
                <span className="truncate font-medium">{club.name}</span>
              </>
            ) : (
              <span className="truncate font-medium text-zinc-500">Platform</span>
            )}
          </div>

          <ThemeToggle compact className="grid size-9 place-items-center rounded-lg text-lg hover:bg-zinc-100 dark:hover:bg-zinc-900" />
          {bell}
          <UserMenu user={user} canSwitchClub={canSwitchClub} />
        </header>

        <main className="flex-1 bg-zinc-50 p-4 md:p-8 dark:bg-zinc-950 print:bg-white print:p-0">{children}</main>
      </div>
    </div>
  );
}

function UserMenu({ user, canSwitchClub }: Pick<ShellProps, "user" | "canSwitchClub">) {
  return (
    // <details>: JavaScript gerektirmeyen basit açılır menü
    <details className="group relative">
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-900 [&::-webkit-details-marker]:hidden">
        <span className="grid size-9 place-items-center rounded-full bg-brand text-xs font-semibold text-white shadow-sm ring-2 ring-white dark:ring-zinc-950">
          {initials(user.name)}
        </span>
        <span className="hidden text-left sm:block">
          <span className="block text-sm font-medium leading-tight">{user.name}</span>
          <span className="block text-xs leading-tight text-zinc-500">
            {user.roleLabel ?? (user.isSuperAdmin ? "Süper admin" : "")}
          </span>
        </span>
        <Icon name="chevron" className="size-4 text-zinc-400 transition group-open:rotate-180" />
      </summary>

      <div className="absolute right-0 mt-2 w-56 overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-lg dark:border-zinc-800 dark:bg-zinc-950">
        <div className="border-b border-zinc-200 px-4 py-3 dark:border-zinc-800">
          <p className="truncate text-sm font-medium">{user.name}</p>
          <p className="truncate text-xs text-zinc-500">@{user.username}</p>
        </div>
        {canSwitchClub && (
          <Link
            href="/kulup-sec"
            className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-900"
          >
            <Icon name="swap" className="size-4" />
            Kulüp değiştir
          </Link>
        )}
        <Link
          href="/sifre-degistir"
          className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-900"
        >
          <Icon name="settings" className="size-4" />
          Şifre değiştir
        </Link>
        <form action={logout}>
          <button
            type="submit"
            className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm text-red-600 hover:bg-zinc-100 dark:text-red-400 dark:hover:bg-zinc-900"
          >
            <Icon name="logout" className="size-4" />
            Çıkış yap
          </button>
        </form>
      </div>
    </details>
  );
}

// "Demo Satranç Kulübü" → "DS"
function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toLocaleUpperCase("tr"))
    .join("");
}

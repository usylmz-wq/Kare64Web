import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { getClubDb, getCurrentUser, requireRole } from "@/lib/auth";
import { Role } from "@/lib/constants";
import { courseLinksByGroup } from "@/lib/group-courses";
import { ActionForm } from "../action-form";
import { Loading, PageTitle, primaryButtonClass, secondaryButtonClass } from "../ui";
import { deleteGroupAction } from "./actions";
import { ClassCard } from "./class-card";
import { CreateGroupForm } from "./create-group-form";

export const metadata: Metadata = { title: "Sınıflar — Kare64" };
type Search = Promise<{ q?: string; yeni?: string; sayfa?: string }>;
const PAGE_SIZE = 10;

const TrashIcon = (
  <svg viewBox="0 0 24 24" aria-hidden className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" />
  </svg>
);

// 4.1 Sınıf listesi (yönetici: tablo + üstte açılan "Sınıf ekle" paneli, eğitmen: kendi sınıfları kart olarak)
// 23.1 kapasite, aktif/pasif, ders programı (ana müfredat)
export default function GroupsPage({ searchParams }: { searchParams: Search }) {
  return (
    <div className="mx-auto max-w-6xl">
      <Suspense fallback={<Loading />}>
        <Groups searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

type Course = { courseId: string; title: string; isPrimary: boolean };

function Program({ list }: { list: Course[] }) {
  if (list.length === 0) return <span className="text-xs text-amber-600 dark:text-amber-400">müfredat yok</span>;
  const primary = list.find((c) => c.isPrimary) ?? list[0];
  const rest = list.length - 1;
  return (
    <span>
      {primary.title}
      {rest > 0 && <span className="ml-1 text-xs text-zinc-500" title={list.filter((c) => c !== primary).map((c) => c.title).join(", ")}>+{rest}</span>}
    </span>
  );
}

function Seats({ count, capacity }: { count: number; capacity: number | null }) {
  const full = capacity !== null && count >= capacity;
  return (
    <span title={full ? "Sınıf dolu" : undefined}
      className={`inline-block rounded-full border px-2 py-0.5 text-xs font-medium tabular-nums ${full ? "border-amber-500 text-amber-600 dark:text-amber-400" : "border-sky-500/60 text-sky-600 dark:text-sky-400"}`}>
      {count}{capacity !== null ? ` / ${capacity}` : ""}
    </span>
  );
}

async function Groups({ searchParams }: { searchParams: Search }) {
  const club = await requireRole([Role.ADMIN, Role.COACH]);
  const me = await getCurrentUser();
  const db = await getClubDb();
  const isAdmin = club.role === Role.ADMIN;
  const { q = "", yeni, sayfa } = await searchParams;
  const query = q.trim().slice(0, 100);

  const [groups, coaches, courses, links] = await Promise.all([
    db.group.findMany({
      where: { ...(isAdmin ? {} : { coachId: me.id }), ...(query ? { name: { contains: query } } : {}) },
      select: {
        id: true, name: true, level: true, capacity: true, isActive: true,
        coach: { select: { name: true } },
        _count: { select: { members: true } },
      },
      orderBy: [{ isActive: "desc" }, { name: "asc" }],
    }),
    isAdmin
      ? db.clubMember.findMany({
          where: { isActive: true, role: { in: [Role.COACH, Role.ADMIN] } },
          select: { user: { select: { id: true, name: true } } },
          orderBy: { user: { name: "asc" } },
        })
      : [],
    isAdmin ? db.course.findMany({ select: { id: true, title: true }, orderBy: [{ order: "asc" }, { createdAt: "asc" }] }) : [],
    courseLinksByGroup(club.clubId),
  ]);
  const active = groups.filter((g) => g.isActive).length;
  const levels = [...new Set(groups.map((g) => g.level).filter(Boolean))] as string[];
  const showForm = isAdmin && yeni === "1";
  // Yönetici tablosu sayfalı (10'ar); eğitmen kartları hepsi birden
  const pages = isAdmin ? Math.max(1, Math.ceil(groups.length / PAGE_SIZE)) : 1;
  const page = Math.min(pages, Math.max(1, Number(sayfa) || 1));
  const shown = isAdmin ? groups.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE) : groups;
  const pageHref = (p: number) => {
    const sp = new URLSearchParams();
    if (query) sp.set("q", query);
    if (yeni === "1") sp.set("yeni", "1");
    if (p > 1) sp.set("sayfa", String(p));
    const s = sp.toString();
    return s ? `/siniflar?${s}` : "/siniflar";
  };

  return (
    <>
      <PageTitle
        title={isAdmin ? "Sınıflar" : "Sınıflarım"}
        sub={isAdmin ? "Sınıflarını tanımla; eğitmen, kapasite ve ders programı (müfredat) ata." : `${active} aktif sınıf`}
        action={isAdmin ? (
          <div className="flex gap-2">
            <Link href="/mufredat/atama" className={secondaryButtonClass}>Müfredat atama</Link>
            {!showForm && <Link href="/siniflar?yeni=1" className={primaryButtonClass}>＋ Sınıf ekle</Link>}
          </div>
        ) : undefined}
      />

      {showForm && <CreateGroupForm coaches={coaches.map((c) => c.user)} courses={courses} levels={levels} />}

      <form className="mb-3 flex gap-2" role="search">
        {yeni === "1" && <input type="hidden" name="yeni" value="1" />}
        <input name="q" defaultValue={query} placeholder="🔍 Sınıf ara…" aria-label="Sınıf ara"
          className="w-full max-w-xs rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900" />
        {query && <Link href="/siniflar" className="self-center text-sm text-zinc-500 hover:underline">temizle</Link>}
      </form>

      {groups.length === 0 ? (
        <p className="text-sm text-zinc-500">{query ? "Aramaya uyan sınıf yok." : "Henüz sınıf yok."}</p>
      ) : isAdmin ? (
        <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <table className="w-full text-sm">
            <thead className="border-b border-zinc-200 bg-zinc-50 text-left text-xs uppercase tracking-wide text-zinc-500 dark:border-zinc-800 dark:bg-zinc-800/50">
              <tr>
                <th className="px-4 py-2.5 font-medium">Sınıf</th>
                <th className="px-4 py-2.5 font-medium">Seviye</th>
                <th className="px-4 py-2.5 font-medium">Öğrenci</th>
                <th className="px-4 py-2.5 font-medium">Eğitmen</th>
                <th className="px-4 py-2.5 font-medium">Ders programı</th>
                <th className="px-4 py-2.5 font-medium">Durum</th>
                <th className="px-4 py-2.5 text-right font-medium">İşlemler</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {shown.map((g) => (
                <tr key={g.id} className={g.isActive ? "" : "text-zinc-400"}>
                  <td className="px-4 py-2.5"><Link href={`/siniflar/${g.id}`} className="font-semibold hover:underline">{g.name}</Link></td>
                  <td className="px-4 py-2.5 text-zinc-500">{g.level ?? "—"}</td>
                  <td className="px-4 py-2.5"><Seats count={g._count.members} capacity={g.capacity} /></td>
                  <td className="px-4 py-2.5">{g.coach?.name ?? <span className="text-amber-600 dark:text-amber-400">atanmadı</span>}</td>
                  <td className="px-4 py-2.5"><Program list={links.byGroup.get(g.id) ?? []} /></td>
                  <td className="px-4 py-2.5">
                    <span className={`rounded-full border px-2 py-0.5 text-xs font-medium ${g.isActive ? "border-emerald-500 text-emerald-600 dark:text-emerald-400" : "border-zinc-400 text-zinc-500"}`}>
                      {g.isActive ? "Aktif" : "Pasif"}
                    </span>
                  </td>
                  <td className="px-4 py-2.5">
                    <div className="flex items-center justify-end gap-1">
                      <Link href={`/siniflar/${g.id}#duzenle`} title="Düzenle" aria-label={`${g.name} düzenle`} className="rounded-md p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100">
                        <svg viewBox="0 0 24 24" aria-hidden className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4" /></svg>
                      </Link>
                      <ActionForm action={deleteGroupAction.bind(null, g.id)} submitLabel={TrashIcon} buttonAriaLabel={`${g.name} sil`} pendingLabel="…" confirmText={`"${g.name}" silinsin mi? (Dersi olan sınıf silinemez; pasif yapabilirsin.)`}
                        className="flex" footerClassName="flex items-center" buttonClassName="rounded-md p-1.5 text-zinc-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950" />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {pages > 1 && (
            <nav aria-label="Sayfalar" className="flex items-center justify-center gap-1 border-t border-zinc-200 px-4 py-3 text-sm dark:border-zinc-800">
              {page > 1
                ? <Link href={pageHref(page - 1)} className="rounded-md px-2.5 py-1 text-sky-600 hover:bg-zinc-100 dark:text-sky-400 dark:hover:bg-zinc-800">‹ Önceki</Link>
                : <span className="px-2.5 py-1 text-zinc-400">‹ Önceki</span>}
              {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
                <Link key={p} href={pageHref(p)} aria-current={p === page ? "page" : undefined}
                  className={`min-w-8 rounded-md px-2.5 py-1 text-center ${p === page ? "bg-sky-600 font-semibold text-white" : "hover:bg-zinc-100 dark:hover:bg-zinc-800"}`}>{p}</Link>
              ))}
              {page < pages
                ? <Link href={pageHref(page + 1)} className="rounded-md px-2.5 py-1 text-sky-600 hover:bg-zinc-100 dark:text-sky-400 dark:hover:bg-zinc-800">Sonraki ›</Link>
                : <span className="px-2.5 py-1 text-zinc-400">Sonraki ›</span>}
            </nav>
          )}
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {groups.map((g) => (
            <ClassCard key={g.id} g={{ id: g.id, name: g.name, level: g.level, isActive: g.isActive, students: g._count.members, capacity: g.capacity, courses: links.byGroup.get(g.id) ?? [] }} />
          ))}
        </div>
      )}
    </>
  );
}

import type { Metadata } from "next";
import { Suspense } from "react";
import { getClubDb, getViewer } from "@/lib/auth";
import { Role } from "@/lib/constants";
import { contentWhere } from "@/lib/content";
import { formatDate } from "@/lib/time";
import { ActionForm } from "../action-form";
import { Empty, Loading, PageTitle, Section, dangerButtonClass, inputClass } from "../ui";
import { deleteMaterialAction } from "../duyurular/actions";
import { MaterialForm } from "./material-form";

export const metadata: Metadata = { title: "Materyaller — Kare64" };
type Search = Promise<{ sinif?: string }>;

// 5.2 Materyal kütüphanesi (bağlantı, PGN, dosya; sınıfa göre)
export default function MaterialsPage({ searchParams }: { searchParams: Search }) {
  return (
    <div className="mx-auto max-w-4xl">
      <Suspense fallback={<Loading />}>
        <Materials searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Materials({ searchParams }: { searchParams: Search }) {
  const v = await getViewer();
  const db = await getClubDb();
  const { sinif = "" } = await searchParams;
  const isStaff = v.role === Role.ADMIN || v.role === Role.COACH;
  const base = await contentWhere(v);

  const [items, myGroups] = await Promise.all([
    db.material.findMany({
      where: { AND: [base, sinif ? { groupId: sinif === "genel" ? null : sinif } : {}] },
      select: {
        id: true, title: true, description: true, url: true, pgn: true, createdAt: true, createdById: true,
        createdBy: { select: { name: true } }, group: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 200,
    }),
    isStaff
      ? db.group.findMany({ where: { isActive: true, ...(v.role === Role.ADMIN ? {} : { coachId: v.userId }) }, select: { id: true, name: true }, orderBy: { name: "asc" } })
      : [],
  ]);

  return (
    <>
      <PageTitle title="Materyaller" sub="Ders notları, bağlantılar, PGN'ler ve dosyalar" />
      <form method="get" className="mb-4 flex gap-2">
        <select name="sinif" defaultValue={sinif} className={`${inputClass} w-56`}>
          <option value="">Hepsi</option>
          <option value="genel">Tüm kulüp</option>
          {(isStaff ? myGroups : []).map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
        </select>
        <button className="rounded-lg border border-zinc-300 px-3 text-sm dark:border-zinc-700">Filtrele</button>
      </form>

      {items.length === 0 ? (
        <Empty>Materyal yok.</Empty>
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((m) => (
            <li key={m.id} className="rounded-xl border border-zinc-200 bg-white shadow-sm dark:bg-zinc-900 p-4 dark:border-zinc-800">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-medium">{m.title}</p>
                  <p className="text-xs text-zinc-500">
                    {m.group?.name ?? "Tüm kulüp"} · {m.createdBy.name} · {formatDate(m.createdAt, v.tz, false)}
                  </p>
                  {m.description && <p className="mt-1 text-sm">{m.description}</p>}
                </div>
                <div className="flex shrink-0 gap-2">
                  {m.url && (
                    <a href={m.url} target={m.url.startsWith("/") ? undefined : "_blank"} rel="noopener noreferrer" className="rounded-lg bg-brand px-3 py-1.5 text-sm font-medium text-white transition hover:brightness-110">
                      {m.url.startsWith("/dosya/") ? "İndir" : "Aç"}
                    </a>
                  )}
                  {(v.role === Role.ADMIN || m.createdById === v.userId) && (
                    <ActionForm action={deleteMaterialAction.bind(null, m.id)} submitLabel="Sil" className="flex" buttonClassName={dangerButtonClass} confirmText="Materyal silinsin mi?" />
                  )}
                </div>
              </div>
              {m.pgn && (
                <details className="mt-2">
                  <summary className="cursor-pointer text-sm text-zinc-500">PGN&apos;i göster</summary>
                  <pre className="mt-2 max-h-64 overflow-auto rounded-lg bg-zinc-50 p-3 text-xs whitespace-pre-wrap dark:bg-zinc-900">{m.pgn}</pre>
                </details>
              )}
            </li>
          ))}
        </ul>
      )}

      {isStaff && (v.role === Role.ADMIN || myGroups.length > 0) && (
        <Section title="Materyal ekle">
          <MaterialForm groups={myGroups} allowClubWide={v.role === Role.ADMIN} />
        </Section>
      )}
    </>
  );
}

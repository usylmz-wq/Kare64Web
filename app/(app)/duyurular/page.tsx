import type { Metadata } from "next";
import { Suspense } from "react";
import { getClubDb, getViewer } from "@/lib/auth";
import { Role } from "@/lib/constants";
import { contentWhere } from "@/lib/content";
import { formatDate, formatTime } from "@/lib/time";
import { ActionForm } from "../action-form";
import { Empty, Field, Loading, PageTitle, Section, dangerButtonClass, inputClass, secondaryButtonClass } from "../ui";
import { createAnnouncementAction, deleteAnnouncementAction, pinAnnouncementAction } from "./actions";

export const metadata: Metadata = { title: "Duyurular — Kare64" };

// 5.1 Duyurular: kulüp geneli veya sınıfa, sabitleme
export default function AnnouncementsPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <Suspense fallback={<Loading />}>
        <Announcements />
      </Suspense>
    </div>
  );
}

async function Announcements() {
  const v = await getViewer();
  const db = await getClubDb();
  const isStaff = v.role === Role.ADMIN || v.role === Role.COACH;

  const [items, groups] = await Promise.all([
    db.announcement.findMany({
      where: await contentWhere(v),
      select: {
        id: true, title: true, body: true, pinned: true, createdAt: true, authorId: true,
        author: { select: { name: true } },
        group: { select: { name: true } },
      },
      orderBy: [{ pinned: "desc" }, { createdAt: "desc" }],
      take: 100,
    }),
    isStaff
      ? db.group.findMany({
          where: { isActive: true, ...(v.role === Role.ADMIN ? {} : { coachId: v.userId }) },
          select: { id: true, name: true },
          orderBy: { name: "asc" },
        })
      : [],
  ]);

  return (
    <>
      <PageTitle title="Duyurular" />
      {isStaff && (v.role === Role.ADMIN || groups.length > 0) && (
        <Section title="Yeni duyuru" className="mt-0 mb-6">
          <ActionForm action={createAnnouncementAction} submitLabel="Yayınla" resetOnSuccess>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Başlık"><input name="title" required maxLength={300} className={inputClass} /></Field>
              <Field label="Kime">
                <select name="groupId" defaultValue={v.role === Role.ADMIN ? "" : groups[0]?.id} className={inputClass}>
                  {v.role === Role.ADMIN && <option value="">Tüm kulüp</option>}
                  {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                </select>
              </Field>
            </div>
            <Field label="Metin"><textarea name="body" required rows={4} className={inputClass} /></Field>
            {v.role === Role.ADMIN && (
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="pinned" className="size-4" /> Üste sabitle</label>
            )}
          </ActionForm>
        </Section>
      )}

      {items.length === 0 ? (
        <Empty>Henüz duyuru yok.</Empty>
      ) : (
        <div className="flex flex-col gap-3">
          {items.map((a) => (
            <article key={a.id} className={`rounded-xl border p-5 ${a.pinned ? "border-amber-300 bg-amber-50/50 dark:border-amber-800 dark:bg-amber-950/20" : "border-zinc-200 dark:border-zinc-800"}`}>
              <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
                {a.pinned && <span className="rounded-full bg-amber-100 px-2 py-0.5 font-medium text-amber-800 dark:bg-amber-900/50 dark:text-amber-300">Sabit</span>}
                <span className="rounded-full bg-zinc-100 px-2 py-0.5 dark:bg-zinc-800">{a.group?.name ?? "Tüm kulüp"}</span>
                <span>{a.author.name} · {formatDate(a.createdAt, v.tz, false)} {formatTime(a.createdAt, v.tz)}</span>
              </div>
              <h2 className="mt-2 text-lg font-semibold">{a.title}</h2>
              <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed">{a.body}</p>
              {(v.role === Role.ADMIN || a.authorId === v.userId) && (
                <div className="mt-3 flex gap-2">
                  {v.role === Role.ADMIN && (
                    <ActionForm action={pinAnnouncementAction.bind(null, a.id, !a.pinned)} submitLabel={a.pinned ? "Sabitlemeyi kaldır" : "Sabitle"} className="flex" buttonClassName={secondaryButtonClass} />
                  )}
                  <ActionForm action={deleteAnnouncementAction.bind(null, a.id)} submitLabel="Sil" className="flex" buttonClassName={dangerButtonClass} confirmText="Duyuru silinsin mi?" />
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </>
  );
}

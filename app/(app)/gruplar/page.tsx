import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { getClubDb, getCurrentUser, requireRole } from "@/lib/auth";
import { Role } from "@/lib/constants";
import { ActionForm } from "../action-form";
import { Loading, PageTitle, Section } from "../ui";
import { createGroupAction } from "./actions";
import { GroupFields } from "./group-fields";

export const metadata: Metadata = { title: "Gruplar — Kare64" };

// 4.1 Grup listesi (yönetici: hepsi + oluşturma, eğitmen: kendi grupları)
export default function GroupsPage() {
  return (
    <div className="mx-auto max-w-5xl">
      <Suspense fallback={<Loading />}>
        <Groups />
      </Suspense>
    </div>
  );
}

async function Groups() {
  const club = await requireRole([Role.ADMIN, Role.COACH]);
  const me = await getCurrentUser();
  const db = await getClubDb();
  const isAdmin = club.role === Role.ADMIN;

  const [groups, coaches] = await Promise.all([
    db.group.findMany({
      where: isAdmin ? {} : { coachId: me.id },
      select: {
        id: true, name: true, level: true,
        coach: { select: { name: true } },
        _count: { select: { members: true } },
      },
      orderBy: { name: "asc" },
    }),
    isAdmin
      ? db.clubMember.findMany({
          where: { isActive: true, role: { in: [Role.COACH, Role.ADMIN] } },
          select: { user: { select: { id: true, name: true } } },
          orderBy: { user: { name: "asc" } },
        })
      : [],
  ]);

  return (
    <>
      <PageTitle title={isAdmin ? "Gruplar" : "Gruplarım"} sub={`${groups.length} grup`} />
      {groups.length === 0 ? (
        <p className="text-sm text-zinc-500">Henüz grup yok.</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {groups.map((g) => (
            <Link key={g.id} href={`/gruplar/${g.id}`} className="rounded-xl border border-zinc-200 p-4 transition hover:border-zinc-900 dark:border-zinc-800 dark:hover:border-zinc-300">
              <p className="font-medium">{g.name}</p>
              <p className="mt-1 text-sm text-zinc-500">{g.level ?? "Seviye belirtilmedi"}</p>
              <p className="mt-3 text-sm">
                {g._count.members} öğrenci · {g.coach ? g.coach.name : <span className="text-amber-600 dark:text-amber-400">eğitmen yok</span>}
              </p>
            </Link>
          ))}
        </div>
      )}

      {isAdmin && (
        <Section title="Yeni grup">
          <ActionForm action={createGroupAction} submitLabel="Grup oluştur" resetOnSuccess className="grid gap-4 sm:grid-cols-2">
            <GroupFields coaches={coaches.map((c) => c.user)} />
          </ActionForm>
        </Section>
      )}
    </>
  );
}

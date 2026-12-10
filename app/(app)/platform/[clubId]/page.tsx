import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireSuperAdmin } from "@/lib/auth";
import { prisma, dbForClub } from "@/lib/tenant-db";
import { ClubPlanLabel, Role, RoleLabel, type ClubPlan } from "@/lib/constants";
import { setClubActive } from "../actions";
import { StatusBadge } from "../../ui";
import { AssignAdminForm } from "./assign-admin-form";
import { ClubLogo } from "@/components/club-logo";

export const metadata: Metadata = { title: "Kulüp — Platform — Kare64" };

// 2.2 + 2.3: kulüp detayı, yönetici atama, pasif/aktif yapma
export default function ClubDetailPage({ params }: { params: Promise<{ clubId: string }> }) {
  return (
    <div className="mx-auto max-w-5xl">
      <Link href="/platform" className="text-sm text-zinc-500 hover:underline">
        ← Kulüpler
      </Link>
      <Suspense fallback={<p className="mt-6 text-zinc-500">Yükleniyor…</p>}>
        <ClubDetail params={params} />
      </Suspense>
    </div>
  );
}

async function ClubDetail({ params }: { params: Promise<{ clubId: string }> }) {
  await requireSuperAdmin();
  const { clubId } = await params;

  const club = await prisma.club.findUnique({ where: { id: clubId } });
  if (!club) notFound();

  const db = dbForClub(clubId); // üyelik sorguları sadece bu kulüp
  const [admins, byRole] = await Promise.all([
    db.clubMember.findMany({
      where: { role: Role.ADMIN },
      select: { isActive: true, user: { select: { name: true, username: true } } },
      orderBy: { joinedAt: "asc" },
    }),
    db.clubMember.groupBy({ by: ["role"], where: { isActive: true }, _count: true }),
  ]);

  return (
    <>
      <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <ClubLogo name={club.name} logoUrl={club.logoUrl} color={club.primaryColor} size={44} />
            <h1 className="text-2xl font-semibold">{club.name}</h1>
            <StatusBadge active={club.isActive} />
          </div>
          <p className="mt-1 text-sm text-zinc-500">
            {club.slug} · {club.city ?? "Şehir yok"} · Plan: {ClubPlanLabel[club.plan as ClubPlan] ?? club.plan}
          </p>
        </div>

        {/* 2.3: Kulüp silinmez, pasif yapılır */}
        <form action={setClubActive.bind(null, club.id, !club.isActive)}>
          <button
            type="submit"
            className={`rounded-lg border px-4 py-2 text-sm font-medium transition ${
              club.isActive
                ? "border-red-300 text-red-700 hover:bg-red-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950"
                : "border-green-300 text-green-700 hover:bg-green-50 dark:border-green-900 dark:text-green-400 dark:hover:bg-green-950"
            }`}
          >
            {club.isActive ? "Kulübü pasif yap" : "Kulübü aktif yap"}
          </button>
        </form>
      </div>

      {!club.isActive && (
        <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
          Bu kulüp pasif. Üyeleri giriş yapınca uyarı görür ve kulübe giremez. Veriler silinmedi.
        </p>
      )}

      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {([Role.ADMIN, Role.COACH, Role.STUDENT, Role.PARENT] as const).map((r) => (
          <div key={r} className="rounded-xl border border-zinc-200 bg-white shadow-sm dark:bg-zinc-900 p-4 dark:border-zinc-800">
            <p className="text-sm text-zinc-500">{RoleLabel[r]}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">
              {byRole.find((x) => x.role === r)?._count ?? 0}
            </p>
          </div>
        ))}
      </div>

      <section className="mt-8 rounded-xl border border-zinc-200 bg-white shadow-sm dark:bg-zinc-900 p-5 dark:border-zinc-800">
        <h2 className="font-semibold">Kulüp yöneticileri</h2>
        {admins.length === 0 ? (
          <p className="mt-2 text-sm text-amber-600 dark:text-amber-400">Henüz yönetici atanmadı.</p>
        ) : (
          <ul className="mt-3 divide-y divide-zinc-200 dark:divide-zinc-800">
            {admins.map((a) => (
              <li key={a.user.username} className="flex items-center justify-between py-2 text-sm">
                <span>
                  <span className="font-medium">{a.user.name}</span>{" "}
                  <span className="text-zinc-500">@{a.user.username}</span>
                </span>
                {!a.isActive && <StatusBadge active={false} />}
              </li>
            ))}
          </ul>
        )}

        <h3 className="mt-6 mb-3 text-sm font-semibold">Yönetici ekle</h3>
        <AssignAdminForm clubId={club.id} />
      </section>
    </>
  );
}

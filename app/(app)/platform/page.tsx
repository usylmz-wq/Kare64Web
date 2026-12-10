import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { requireSuperAdmin } from "@/lib/auth";
import { prisma } from "@/lib/tenant-db";
import { ClubPlanLabel, Role, type ClubPlan } from "@/lib/constants";
import { CreateClubForm } from "./create-club-form";
import { DemoRequests } from "./demo-requests";
import { ClubLogo } from "@/components/club-logo";
import { StatusBadge } from "../ui";

export const metadata: Metadata = { title: "Platform yönetimi — Kare64" };

// 2.1 Süper admin: kulüp listesi + kulüp oluşturma
export default function PlatformPage() {
  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="text-2xl font-semibold">Kulüpler</h1>
      <p className="mt-1 text-sm text-zinc-500">Platformdaki tüm kulüpler</p>
      <Suspense fallback={<p className="mt-6 text-zinc-500">Yükleniyor…</p>}>
        <PlatformContent />
      </Suspense>
    </div>
  );
}

async function PlatformContent() {
  await requireSuperAdmin(); // süper admin değilse /yetkisiz'e gider

  // Club tablosu kulüp verisi değil, kulüplerin kendisi → süper admin tümünü görebilir
  const clubs = await prisma.club.findMany({
    orderBy: [{ isActive: "desc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      slug: true,
      city: true,
      logoUrl: true,
      primaryColor: true,
      plan: true,
      isActive: true,
      createdAt: true,
      _count: { select: { members: { where: { isActive: true } } } },
      members: {
        where: { role: Role.ADMIN, isActive: true },
        select: { user: { select: { name: true } } },
        take: 2,
      },
    },
  });

  return (
    <>
      <div className="mt-6 overflow-x-auto rounded-xl border border-zinc-200 bg-white shadow-sm dark:bg-zinc-900 dark:border-zinc-800">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-zinc-50 text-xs uppercase tracking-wide text-zinc-500 dark:bg-zinc-900">
            <tr>
              <th className="px-4 py-3 font-medium">Kulüp</th>
              <th className="px-4 py-3 font-medium">Şehir</th>
              <th className="px-4 py-3 font-medium">Plan</th>
              <th className="px-4 py-3 font-medium">Yönetici</th>
              <th className="px-4 py-3 text-right font-medium">Üye</th>
              <th className="px-4 py-3 font-medium">Durum</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {clubs.map((c) => (
              <tr key={c.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-900/50">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <ClubLogo name={c.name} logoUrl={c.logoUrl} color={c.primaryColor} size={32} />
                    <div>
                      <Link href={`/platform/${c.id}`} className="font-medium hover:underline">
                        {c.name}
                      </Link>
                      <span className="block text-xs text-zinc-500">{c.slug}</span>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">{c.city ?? "—"}</td>
                <td className="px-4 py-3">{ClubPlanLabel[c.plan as ClubPlan] ?? c.plan}</td>
                <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">
                  {c.members.length > 0 ? (
                    c.members.map((m) => m.user.name).join(", ")
                  ) : (
                    <span className="text-amber-600 dark:text-amber-400">Atanmadı</span>
                  )}
                </td>
                <td className="px-4 py-3 text-right tabular-nums">{c._count.members}</td>
                <td className="px-4 py-3">
                  <StatusBadge active={c.isActive} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <section className="mt-8 rounded-xl border border-zinc-200 bg-white shadow-sm dark:bg-zinc-900 p-5 dark:border-zinc-800">
        <h2 className="mb-4 font-semibold">Yeni kulüp</h2>
        <CreateClubForm />
      </section>

      <DemoRequests />
    </>
  );
}

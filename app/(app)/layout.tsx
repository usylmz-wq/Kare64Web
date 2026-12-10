// Giriş yapılmış tüm sayfaların ortak yerleşimi (yan menü + üst bar).
// (app) bir "route group": klasör adı URL'ye eklenmez → app/(app)/yonetim/page.tsx = /yonetim
//
// Cache Components: oturum okuyan kısım <Suspense> içinde olmalı.

import { Suspense, type ReactNode } from "react";
import { redirect } from "next/navigation";
import { getActiveClub, getCurrentUser } from "@/lib/auth";
import { getUserClubs } from "@/lib/clubs";
import { RoleLabel } from "@/lib/constants";
import { getNavSections } from "@/lib/navigation";
import { brandColor } from "@/lib/brand";
import { cookies } from "next/headers";
import { getNotifications, SEEN_COOKIE } from "@/lib/notifications";
import { AppShell } from "./app-shell";
import { NotificationBell } from "./notification-bell";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<ShellSkeleton />}>
      <Shell>{children}</Shell>
    </Suspense>
  );
}

async function Shell({ children }: { children: ReactNode }) {
  const user = await getCurrentUser(); // giriş yoksa /giris
  if (user.mustChangePassword) redirect("/sifre-degistir");
  const [club, clubs] = await Promise.all([getActiveClub(), getUserClubs(user.id)]);

  // Kulüp seçilmemiş / üyelik geçersiz → seçim ekranı. Süper admin kulüpsüz de girebilir.
  if (!club && clubs.length > 0) redirect("/kulup-sec");
  if (!club && !user.isSuperAdmin) redirect("/giris");

  // 10.5 Bildirimler (kulüp seçiliyse)
  const seenAt = Number((await cookies()).get(SEEN_COOKIE)?.value ?? 0) || 0;
  const notifications = club ? await getNotifications({ clubId: club.clubId, userId: user.id, role: club.role }) : [];

  return (
    <AppShell
      bell={club ? <NotificationBell items={notifications} seenAt={seenAt} /> : null}
      sections={getNavSections(club?.role ?? null, user.isSuperAdmin)}
      club={club && { name: club.name, logoUrl: club.logoUrl, primaryColor: club.primaryColor }}
      brand={brandColor(club?.primaryColor)}
      user={{
        name: user.name,
        username: user.username,
        roleLabel: club ? RoleLabel[club.role] : null,
        isSuperAdmin: user.isSuperAdmin,
      }}
      canSwitchClub={clubs.length > 1}
    >
      {children}
    </AppShell>
  );
}

function ShellSkeleton() {
  return (
    <div className="flex flex-1">
      <div className="hidden w-64 border-r border-zinc-200 md:block dark:border-zinc-800" />
      <div className="flex-1">
        <div className="h-14 border-b border-zinc-200 dark:border-zinc-800" />
      </div>
    </div>
  );
}

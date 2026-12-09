// lib/navigation.ts
// Yan menü: role göre hangi bağlantılar görünür.
// soon: true → henüz yapılmadı, menüde soluk "Yakında" olarak görünür (tıklanamaz).
//
// UYARI: Menüde görünmemek yetki kontrolü DEĞİLDİR. Her sayfa kendi içinde requireRole() çağırır.

import { Role } from "./constants";

export type IconName =
  | "home" | "settings" | "users" | "groups" | "calendar" | "check"
  | "book" | "puzzle" | "game" | "trophy" | "megaphone" | "child" | "shield" | "wallet" | "chart" | "star" | "learn";

export type NavItem = { href: string; label: string; icon: IconName; soon?: boolean };
export type NavSection = { title?: string; items: NavItem[] };

const I = {
  members: { href: "/uyeler", label: "Üyeler", icon: "users" },
  groups: { href: "/siniflar", label: "Sınıflar", icon: "groups" },
  schedule: { href: "/ders-programi", label: "Ders programı", icon: "calendar" },
  attendance: { href: "/yoklama", label: "Yoklama", icon: "check" },
  announcements: { href: "/duyurular", label: "Duyurular", icon: "megaphone" },
  materials: { href: "/materyaller", label: "Materyaller", icon: "book" },
  assignments: { href: "/odevler", label: "Ödevler", icon: "check" },
  learn: { href: "/ogren", label: "Öğren", icon: "learn" },
  puzzles: { href: "/bulmacalar", label: "Bulmacalar", icon: "puzzle" },
  analysis: { href: "/analiz", label: "Analiz", icon: "chart" },
  play: { href: "/oyna", label: "Canlı oyun", icon: "game" },
  tournaments: { href: "/turnuvalar", label: "Turnuvalar", icon: "trophy" },
  leaderboard: { href: "/liderlik", label: "Liderlik", icon: "star" },
  fees: { href: "/aidat", label: "Aidat", icon: "wallet" },
  settings: { href: "/ayarlar", label: "Kulüp ayarları", icon: "settings" },
} satisfies Record<string, NavItem>;

const BY_ROLE: Record<Role, NavItem[]> = {
  ADMIN: [I.members, I.groups, I.schedule, I.attendance, I.announcements, I.materials, I.assignments, I.learn, I.puzzles, I.play, I.analysis, I.tournaments, I.leaderboard, I.fees, I.settings],
  COACH: [{ ...I.groups, label: "Sınıflarım" }, I.schedule, I.attendance, I.announcements, I.materials, I.assignments, I.learn, I.puzzles, I.play, I.analysis, I.tournaments, I.leaderboard],
  STUDENT: [
    { href: "/ilerleme", label: "İlerlemem", icon: "chart" },
    { ...I.schedule, label: "Ders programım" },
    { ...I.assignments, label: "Ödevlerim" },
    I.learn, I.puzzles, I.play, I.analysis, I.tournaments, I.leaderboard, I.announcements, I.materials,
  ],
  PARENT: [{ href: "/cocugum", label: "Çocuğum", icon: "child" }, I.schedule, I.announcements],
};

export function getNavSections(role: Role | null, isSuperAdmin: boolean): NavSection[] {
  const sections: NavSection[] = [{ items: [{ href: "/", label: "Panel", icon: "home" }] }];
  if (role) sections.push({ title: "Kulüp", items: BY_ROLE[role] });
  if (isSuperAdmin) {
    sections.push({
      title: "Platform",
      items: [{ href: "/platform", label: "Platform yönetimi", icon: "shield" }],
    });
  }
  return sections;
}

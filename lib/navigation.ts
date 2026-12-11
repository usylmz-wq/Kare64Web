// lib/navigation.ts
// Yan menü: role göre hangi bağlantılar görünür.
// soon: true → henüz yapılmadı, menüde soluk "Yakında" olarak görünür (tıklanamaz).
//
// UYARI: Menüde görünmemek yetki kontrolü DEĞİLDİR. Her sayfa kendi içinde requireRole() çağırır.

import { Role } from "./constants";

export type IconName =
  | "home" | "settings" | "users" | "groups" | "calendar" | "check"
  | "book" | "puzzle" | "game" | "trophy" | "megaphone" | "child" | "shield" | "wallet" | "chart" | "star" | "learn" | "award" | "layers" | "branch" | "doc";

export type NavItem = { href: string; label: string; icon: IconName; soon?: boolean };
export type NavSection = { title?: string; items: NavItem[] };

const I = {
  members: { href: "/uyeler", label: "Üyeler", icon: "users" },
  groups: { href: "/siniflar", label: "Sınıflar", icon: "groups" },
  schedule: { href: "/ders-programi", label: "Ders programı", icon: "calendar" },
  attendance: { href: "/yoklama", label: "Yoklama", icon: "check" },
  announcements: { href: "/duyurular", label: "Duyurular", icon: "megaphone" },
  materials: { href: "/materyaller", label: "Materyaller", icon: "book" },
  curriculum: { href: "/mufredat", label: "Müfredat", icon: "layers" },
  courseAssign: { href: "/mufredat/atama", label: "Müfredat atama", icon: "layers" }, // 23.1 sadece yönetici
  library: { href: "/kutuphane", label: "Eğitim kütüphanesi", icon: "book" },
  progress: { href: "/ders-ilerlemesi", label: "Ders ilerlemesi", icon: "chart" },
  reportCard: { href: "/karne", label: "Gelişim karnesi", icon: "doc" },
  assignments: { href: "/odevler", label: "Ödevler", icon: "check" },
  learn: { href: "/ogren", label: "Öğren", icon: "learn" },
  puzzles: { href: "/bulmacalar", label: "Bulmacalar", icon: "puzzle" },
  openings: { href: "/acilislar", label: "Açılışlar", icon: "branch" },
  analysis: { href: "/analiz", label: "Analiz", icon: "chart" },
  play: { href: "/oyna", label: "Canlı oyun", icon: "game" },
  simul: { href: "/simultane", label: "Simultane", icon: "groups" },
  tournaments: { href: "/turnuvalar", label: "Turnuvalar", icon: "trophy" },
  leaderboard: { href: "/liderlik", label: "Liderlik", icon: "star" },
  stars: { href: "/yildizlar", label: "Yıldızlar", icon: "award" },
  certificates: { href: "/sertifikalar", label: "Sertifikalar", icon: "trophy" },
  fees: { href: "/aidat", label: "Aidat", icon: "wallet" },
  settings: { href: "/ayarlar", label: "Kulüp ayarları", icon: "settings" },
} satisfies Record<string, NavItem>;

// 17.2 Menü grupları: uzun düz liste yerine başlıklar altında (Öğretim, Çalışma, Oyun, Kulüp…)
const BY_ROLE: Record<Role, NavSection[]> = {
  ADMIN: [
    { title: "Öğretim", items: [I.groups, I.schedule, I.attendance, I.library, I.curriculum, I.courseAssign, I.progress, I.reportCard, I.assignments, I.stars] },
    { title: "Çalışma", items: [I.learn, I.puzzles, I.openings, I.analysis] },
    { title: "Oyun", items: [I.play, I.simul, I.tournaments, I.leaderboard] },
    { title: "Kulüp", items: [I.members, I.announcements, I.materials, I.fees, I.settings] },
  ],
  COACH: [
    { title: "Öğretim", items: [{ ...I.groups, label: "Sınıflarım" }, I.schedule, I.attendance, I.library, I.curriculum, I.progress, I.reportCard, I.assignments, I.stars] },
    { title: "Çalışma", items: [I.learn, I.puzzles, I.openings, I.analysis] },
    { title: "Oyun", items: [I.play, I.simul, I.tournaments, I.leaderboard] },
    { title: "Kulüp", items: [I.announcements, I.materials] },
  ],
  STUDENT: [
    {
      title: "Benim",
      items: [
        { href: "/ilerleme", label: "İlerlemem", icon: "chart" },
        { ...I.reportCard, label: "Karnem" },
        { ...I.schedule, label: "Ders programım" },
        { ...I.assignments, label: "Ödevlerim" },
        I.stars,
        { ...I.certificates, label: "Sertifikalarım" },
      ],
    },
    { title: "Çalışma", items: [I.learn, I.puzzles, I.openings, I.analysis] },
    { title: "Oyun", items: [I.play, I.simul, I.tournaments, I.leaderboard] },
    { title: "Kulüp", items: [I.announcements, I.materials] },
  ],
  PARENT: [{ title: "Kulüp", items: [{ href: "/cocugum", label: "Çocuğum", icon: "child" }, { ...I.reportCard, label: "Karne" }, I.certificates, I.schedule, I.stars, I.announcements] }],
};

export function getNavSections(role: Role | null, isSuperAdmin: boolean): NavSection[] {
  const sections: NavSection[] = [{ items: [{ href: "/", label: "Panel", icon: "home" }] }];
  if (role) sections.push(...BY_ROLE[role]);
  if (isSuperAdmin) {
    sections.push({
      title: "Platform",
      items: [{ href: "/platform", label: "Platform yönetimi", icon: "shield" }],
    });
  }
  return sections;
}

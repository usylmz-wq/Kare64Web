// lib/tournament/open.ts — Faz 15: misafir oyuncular, açık kayıt, herkese açık sonuç sayfası
//
// Misafir = User (isGuest=true, isActive=false, rastgele şifre → giriş yapamaz), hiçbir kulübe üye değil.
// Sadece yüz yüze turnuvalarda (online oyun için hesap gerekir). Veri sahibi: guestOfClubId.

import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { prisma, dbForClub } from "../tenant-db";
import { Role, TournamentStatus } from "../constants";
import type { Viewer } from "../content";
import type { Result } from "../members";

const fail = (error: string): Result => ({ ok: false, error });
const staff = (v: Viewer) => v.role === Role.ADMIN || v.role === Role.COACH;
const THIS_YEAR = new Date().getFullYear();
export const ApplicationStatus = { PENDING: "PENDING", APPROVED: "APPROVED", REJECTED: "REJECTED" } as const;

// Açık sayfada çocukların tam adı yerine "Ali Y." (ilk ad(lar) + soyadın baş harfi)
export function displayName(name: string, full: boolean) {
  if (full) return name;
  const parts = name.trim().split(/\s+/);
  if (parts.length < 2) return parts[0] ?? "";
  return `${parts.slice(0, -1).join(" ")} ${parts.at(-1)![0].toLocaleUpperCase("tr")}.`;
}

type GuestInput = { name: string; birthYear: string; clubName: string; ukdRating: string };

function checkGuest(input: GuestInput) {
  const name = input.name.trim().replace(/\s+/g, " ");
  if (name.length < 3 || name.length > 200 || !name.includes(" ")) return { error: "Ad ve soyadı yazın." };
  const by = input.birthYear ? Number(input.birthYear) : null;
  if (by !== null && !(Number.isInteger(by) && by >= 1920 && by <= THIS_YEAR)) return { error: "Doğum yılı geçersiz." };
  const ukd = input.ukdRating ? Number(input.ukdRating) : null;
  if (ukd !== null && !(Number.isInteger(ukd) && ukd >= 0 && ukd <= 3000)) return { error: "UKD puanı geçersiz." };
  return { name, birthYear: by, ukdRating: ukd, clubName: input.clubName.trim().slice(0, 200) || null };
}

async function createGuestPlayer(clubId: string, tournamentId: string, g: { name: string; birthYear: number | null; ukdRating: number | null; clubName: string | null }) {
  return prisma.user.create({
    data: {
      username: `misafir-${randomBytes(9).toString("hex")}`,
      name: g.name, birthYear: g.birthYear, ukdRating: g.ukdRating,
      passwordHash: await bcrypt.hash(randomBytes(24).toString("hex"), 10),
      isActive: false, isGuest: true, guestClubName: g.clubName, guestOfClubId: clubId,
      tournamentEntries: { create: { tournamentId } },
    },
  });
}

async function openOfflineTournament(v: Viewer, tournamentId: string) {
  const t = await dbForClub(v.clubId).tournament.findFirst({ where: { id: tournamentId } });
  if (!t) return { error: "Turnuva bulunamadı." };
  if (t.isOnline) return { error: "Misafir oyuncular sadece yüz yüze turnuvalara katılabilir (online oyun için hesap gerekir)." };
  if (t.status !== TournamentStatus.REGISTRATION) return { error: "Kayıtlar kapalı." };
  return { t };
}

// 15.1 Eğitmen misafir oyuncu ekler
export async function addGuest(v: Viewer, tournamentId: string, input: GuestInput): Promise<Result> {
  if (!staff(v)) return fail("Yetkin yok.");
  const o = await openOfflineTournament(v, tournamentId);
  if ("error" in o) return fail(o.error!);
  const g = checkGuest(input);
  if ("error" in g) return fail(g.error!);
  await createGuestPlayer(v.clubId, tournamentId, g);
  return { ok: true, message: `${g.name} misafir olarak eklendi.` };
}

// Açık sayfa ayarları
export async function setPublicSettings(v: Viewer, tournamentId: string, s: { isPublic: boolean; showFullNames: boolean; publicNote: string }): Promise<Result> {
  if (!staff(v)) return fail("Yetkin yok.");
  const t = await dbForClub(v.clubId).tournament.findFirst({ where: { id: tournamentId } });
  if (!t) return fail("Turnuva bulunamadı.");
  await dbForClub(v.clubId).tournament.update({
    where: { id: tournamentId },
    data: { isPublic: s.isPublic, showFullNames: s.showFullNames, publicNote: s.publicNote.trim().slice(0, 2000) || null },
  });
  return { ok: true, message: s.isPublic ? "Turnuva herkese açık." : "Turnuva sadece kulüp içi." };
}

// ── 15.2 Herkese açık başvuru ──

const hits = new Map<string, number[]>();
function rateLimited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 3_600_000);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > 10;
}

export type ApplyInput = GuestInput & { parentName: string; phone: string; email: string; kvkk: boolean; website: string; startedAt: number };

export async function applyToTournament(tournamentId: string, input: ApplyInput, ip: string): Promise<Result> {
  if (input.website || Date.now() - input.startedAt < 3000) return { ok: true, message: "Başvurunuz alındı." }; // bot
  if (rateLimited(ip)) return fail("Çok fazla deneme. Lütfen daha sonra tekrar deneyin.");
  const t = await prisma.tournament.findFirst({ where: { id: tournamentId, isPublic: true, club: { isActive: true } } });
  if (!t || t.isOnline) return fail("Bu turnuvaya dışarıdan kayıt yapılamıyor.");
  if (t.status !== TournamentStatus.REGISTRATION) return fail("Kayıtlar kapandı.");
  const g = checkGuest(input);
  if ("error" in g) return fail(g.error!);
  const phone = input.phone.replace(/[^\d+ ]/g, "").trim();
  if (phone.replace(/\D/g, "").length < 10) return fail("Telefon numarası gerekli.");
  const email = input.email.trim().toLowerCase();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return fail("E-posta adresi geçersiz.");
  const minor = g.birthYear === null || THIS_YEAR - g.birthYear < 18;
  const parentName = input.parentName.trim();
  if (minor && parentName.length < 3) return fail("18 yaşından küçük oyuncular için veli adı gerekli.");
  if (!input.kvkk) return fail("Aydınlatma metnini onaylamanız gerekiyor.");
  const dup = await prisma.tournamentApplication.findFirst({ where: { tournamentId, name: g.name, birthYear: g.birthYear, status: { not: ApplicationStatus.REJECTED } } });
  if (dup) return fail("Bu oyuncu için zaten başvuru yapılmış.");
  await prisma.tournamentApplication.create({
    data: {
      tournamentId, name: g.name, birthYear: g.birthYear, clubName: g.clubName, ukdRating: g.ukdRating,
      parentName: parentName || null, phone, email: email || null, kvkkConsent: true, ip: ip.slice(0, 64),
    },
  });
  return { ok: true, message: "Başvurunuz alındı. Düzenleyen kulüp onayladığında oyuncu listesinde görünecek." };
}

export async function decideApplication(v: Viewer, applicationId: string, approve: boolean): Promise<Result> {
  if (!staff(v)) return fail("Yetkin yok.");
  const a = await prisma.tournamentApplication.findUnique({ where: { id: applicationId } });
  if (!a || a.status !== ApplicationStatus.PENDING) return fail("Başvuru bulunamadı.");
  // Turnuva bu kulübün mü? (TournamentApplication'da clubId yok → üst kayıt üzerinden)
  if (!approve) {
    if (!(await dbForClub(v.clubId).tournament.findFirst({ where: { id: a.tournamentId } }))) return fail("Başvuru bulunamadı.");
    await prisma.tournamentApplication.update({ where: { id: a.id }, data: { status: ApplicationStatus.REJECTED } });
    return { ok: true, message: "Başvuru reddedildi." };
  }
  const o = await openOfflineTournament(v, a.tournamentId);
  if ("error" in o) return fail(o.error!);
  const guest = await createGuestPlayer(v.clubId, a.tournamentId, { name: a.name, birthYear: a.birthYear, ukdRating: a.ukdRating, clubName: a.clubName });
  await prisma.tournamentApplication.update({ where: { id: a.id }, data: { status: ApplicationStatus.APPROVED, guestUserId: guest.id } });
  return { ok: true, message: `${a.name} turnuvaya eklendi.` };
}

// KVKK: reddedilen başvurunun kişisel verisini sil
export async function deleteApplication(v: Viewer, applicationId: string): Promise<Result> {
  if (!staff(v)) return fail("Yetkin yok.");
  const a = await prisma.tournamentApplication.findUnique({ where: { id: applicationId } });
  if (!a || !(await dbForClub(v.clubId).tournament.findFirst({ where: { id: a.tournamentId } }))) return fail("Başvuru bulunamadı.");
  if (a.status === ApplicationStatus.APPROVED) return fail("Onaylanmış başvuru silinemez (oyuncu turnuvada).");
  await prisma.tournamentApplication.delete({ where: { id: a.id } });
  return { ok: true, message: "Başvuru silindi." };
}

// ── 15.3 Herkese açık sayfa verisi (giriş gerekmez; sadece isPublic turnuvalar) ──
export async function publicTournament(id: string) {
  const t = await prisma.tournament.findFirst({
    where: { id, isPublic: true, club: { isActive: true } },
    include: { club: { select: { id: true, name: true, city: true, logoUrl: true, primaryColor: true } } },
  });
  if (!t) return null;
  const [players, rounds] = await Promise.all([
    prisma.tournamentPlayer.findMany({
      where: { tournamentId: id },
      select: { userId: true, score: true, tiebreak1: true, tiebreak2: true, seed: true, withdrawn: true, user: { select: { name: true, isGuest: true, guestClubName: true, ukdRating: true } } },
      orderBy: [{ score: "desc" }, { tiebreak1: "desc" }, { tiebreak2: "desc" }, { seed: "asc" }],
    }),
    prisma.round.findMany({
      where: { tournamentId: id },
      orderBy: { number: "desc" },
      select: { number: true, pairings: { orderBy: { board: "asc" }, select: { board: true, whiteId: true, blackId: true, result: true } } },
    }),
  ]);
  const nameOf = new Map(players.map((p) => [p.userId, displayName(p.user.name, t.showFullNames)]));
  return {
    t,
    players: players.map((p) => ({
      id: p.userId, name: nameOf.get(p.userId)!, club: p.user.isGuest ? p.user.guestClubName : t.club.name,
      rating: p.user.isGuest ? p.user.ukdRating : null, score: p.score, buchholz: p.tiebreak1, sb: p.tiebreak2, withdrawn: p.withdrawn,
    })),
    rounds: rounds.map((r) => ({
      number: r.number,
      pairings: r.pairings.map((x) => ({ board: x.board, white: nameOf.get(x.whiteId) ?? "?", black: x.blackId ? nameOf.get(x.blackId) ?? "?" : null, result: x.result })),
    })),
  };
}

// lib/members.ts
// Kulüp üyeleri iş mantığı (Faz 3). Her fonksiyon clubId alır ve sadece o kulübün verisine dokunur.
// Yetki kontrolü (requireRole) bu fonksiyonları çağıran Server Action'ın işidir.

import bcrypt from "bcryptjs";
import { prisma, dbForClub } from "./tenant-db";
import { Role } from "./constants";
import { MIN_PASSWORD, USERNAME_RE, USERNAME_RULE, uniqueUsername } from "./accounts";

export type Result = { ok: true; message: string } | { ok: false; error: string };
const fail = (error: string): Result => ({ ok: false, error });

const ROLES = Object.values(Role) as string[];
const THIS_YEAR = new Date().getFullYear();

export function parseBirthYear(raw: string): number | null | "invalid" {
  if (!raw) return null;
  const y = Number(raw);
  return Number.isInteger(y) && y >= 1920 && y <= THIS_YEAR ? y : "invalid";
}

// ── 3.1 Tek üye ekleme ──────────────────────────

export async function createMember(
  clubId: string,
  input: { name: string; username: string; password: string; role: string; birthYear: string },
): Promise<Result> {
  const name = input.name.trim();
  const username = input.username.trim();
  if (name.length < 2) return fail("Ad soyad en az 2 karakter olmalı.");
  if (!ROLES.includes(input.role)) return fail("Geçersiz rol.");
  if (!USERNAME_RE.test(username)) return fail(USERNAME_RULE);
  if (input.password.length < MIN_PASSWORD) return fail(`Geçici şifre en az ${MIN_PASSWORD} karakter olmalı.`);
  const birthYear = parseBirthYear(input.birthYear);
  if (birthYear === "invalid") return fail("Doğum yılı geçersiz.");

  if (await prisma.user.findUnique({ where: { username }, select: { id: true } })) {
    return fail(`"${username}" kullanıcı adı alınmış.`);
  }
  await prisma.user.create({
    data: {
      username,
      name,
      birthYear,
      passwordHash: await bcrypt.hash(input.password, 10),
      mustChangePassword: true,
      clubMemberships: { create: { clubId, role: input.role } }, // üyelik SADECE bu kulübe
    },
  });
  return { ok: true, message: `${name} eklendi. Kullanıcı adı: ${username}` };
}

// ── 3.2 Toplu öğrenci ekleme ────────────────────

export type BulkRow = { name: string; birthYear: string };
export type BulkCreated = { name: string; username: string; password: string };

export async function bulkCreateStudents(
  clubId: string,
  rows: BulkRow[],
  makePassword: () => string,
): Promise<{ ok: true; created: BulkCreated[] } | { ok: false; error: string }> {
  if (rows.length === 0) return { ok: false, error: "Eklenecek satır yok." };
  if (rows.length > 300) return { ok: false, error: "Tek seferde en fazla 300 öğrenci eklenebilir." };

  // Önce HEPSİNİ doğrula; tek hata varsa hiçbiri eklenmez
  for (const [i, r] of rows.entries()) {
    if (r.name.trim().length < 2) return { ok: false, error: `${i + 1}. satır: ad soyad eksik.` };
    if (parseBirthYear(r.birthYear.trim()) === "invalid") {
      return { ok: false, error: `${i + 1}. satır: doğum yılı geçersiz (${r.birthYear}).` };
    }
  }

  const taken = new Set<string>();
  const prepared = [];
  for (const r of rows) {
    const username = await uniqueUsername(r.name, taken);
    const password = makePassword();
    prepared.push({
      name: r.name.trim(),
      birthYear: parseBirthYear(r.birthYear.trim()) as number | null,
      username,
      password,
      passwordHash: await bcrypt.hash(password, 10),
    });
  }

  // Hepsi tek transaction: biri hata verirse hiçbiri kaydedilmez
  await prisma.$transaction(
    prepared.map((p) =>
      prisma.user.create({
        data: {
          username: p.username,
          name: p.name,
          birthYear: p.birthYear,
          passwordHash: p.passwordHash,
          mustChangePassword: true,
          clubMemberships: { create: { clubId, role: Role.STUDENT } },
        },
      }),
    ),
  );
  return { ok: true, created: prepared.map(({ name, username, password }) => ({ name, username, password })) };
}

// ── Üye bulma (her işlemden önce: bu kulübün üyesi mi?) ──

export async function getMember(clubId: string, memberId: string) {
  return dbForClub(clubId).clubMember.findFirst({
    where: { id: memberId },
    select: {
      id: true,
      role: true,
      isActive: true,
      rating: true,
      joinedAt: true,
      user: {
        select: { id: true, name: true, username: true, birthYear: true, isSuperAdmin: true, mustChangePassword: true, parentConsentAt: true },
      },
    },
  });
}

// ── Rol değiştirme / pasif yapma ───────────────

export async function updateMember(
  clubId: string,
  actorUserId: string,
  memberId: string,
  input: { role?: string; isActive?: boolean },
): Promise<Result> {
  const member = await getMember(clubId, memberId);
  if (!member) return fail("Üye bulunamadı.");
  if (member.user.id === actorUserId) return fail("Kendi rolünü veya durumunu değiştiremezsin.");
  if (input.role !== undefined && !ROLES.includes(input.role)) return fail("Geçersiz rol.");

  await dbForClub(clubId).clubMember.update({
    where: { id: memberId },
    data: { role: input.role, isActive: input.isActive },
  });
  return { ok: true, message: "Kaydedildi." };
}

// ── 3.3 Veli – öğrenci bağlama ──────────────────

export async function linkParent(clubId: string, parentMemberId: string, studentMemberId: string): Promise<Result> {
  const [parent, student] = await Promise.all([
    getMember(clubId, parentMemberId),
    getMember(clubId, studentMemberId),
  ]);
  // İkisi de BU kulübün aktif üyesi ve doğru rolde olmalı (ParentLink'te clubId yok → burada kontrol)
  if (!parent || parent.role !== Role.PARENT || !parent.isActive) return fail("Veli bu kulüpte bulunamadı.");
  if (!student || student.role !== Role.STUDENT || !student.isActive) return fail("Öğrenci bu kulüpte bulunamadı.");

  await prisma.parentLink.upsert({
    where: { parentId_studentId: { parentId: parent.user.id, studentId: student.user.id } },
    update: {},
    create: { parentId: parent.user.id, studentId: student.user.id },
  });
  return { ok: true, message: `${parent.user.name} → ${student.user.name} bağlandı.` };
}

export async function unlinkParent(clubId: string, parentMemberId: string, studentMemberId: string): Promise<Result> {
  const [parent, student] = await Promise.all([
    getMember(clubId, parentMemberId),
    getMember(clubId, studentMemberId),
  ]);
  if (!parent || !student) return fail("Üye bulunamadı.");
  await prisma.parentLink.deleteMany({ where: { parentId: parent.user.id, studentId: student.user.id } });
  return { ok: true, message: "Bağlantı kaldırıldı." };
}

// Bir üyenin bu kulüpteki veli/çocuk bağlantıları (karşı taraf da bu kulübün üyesi olmalı)
export async function getFamilyLinks(clubId: string, userId: string, role: string) {
  const db = dbForClub(clubId);
  if (role === Role.STUDENT) {
    return db.clubMember.findMany({
      where: { role: Role.PARENT, user: { childrenLinks: { some: { studentId: userId } } } },
      select: { id: true, user: { select: { name: true, username: true } } },
    });
  }
  if (role === Role.PARENT) {
    return db.clubMember.findMany({
      where: { role: Role.STUDENT, user: { parentLinks: { some: { parentId: userId } } } },
      select: { id: true, user: { select: { name: true, username: true } } },
    });
  }
  return [];
}

// ── 3.4 Şifre sıfırlama ─────────────────────────

export async function resetPassword(
  clubId: string,
  actorUserId: string,
  memberId: string,
  newPassword: string,
): Promise<Result> {
  const member = await getMember(clubId, memberId);
  if (!member) return fail("Üye bulunamadı.");
  if (member.user.id === actorUserId) return fail("Kendi şifreni 'Şifre değiştir' sayfasından değiştir.");
  if (member.user.isSuperAdmin) return fail("Bu hesabın şifresi buradan sıfırlanamaz.");
  if (newPassword.length < MIN_PASSWORD) return fail(`Geçici şifre en az ${MIN_PASSWORD} karakter olmalı.`);

  // Hesap birden fazla kulüpte kullanılıyorsa, bir kulübün yöneticisi o hesabı ele geçiremesin
  const otherClubs = await prisma.clubMember.count({
    where: { userId: member.user.id, isActive: true, clubId: { not: clubId } },
  });
  if (otherClubs > 0) {
    return fail("Bu kullanıcı başka kulüplere de üye. Şifresini platform yöneticisi sıfırlayabilir.");
  }

  await prisma.user.update({
    where: { id: member.user.id },
    data: { passwordHash: await bcrypt.hash(newPassword, 10), mustChangePassword: true },
  });
  return { ok: true, message: `Şifre sıfırlandı. Geçici şifre: ${newPassword}` };
}

// prisma/seed.ts
// Geliştirme için örnek veri: 1 süper admin + 1 demo kulüp (admin, eğitmen, 3 öğrenci, 1 veli, 1 sınıf).
// Çalıştırma: npx prisma db seed
// Birden fazla çalıştırmak güvenlidir (upsert): kayıtlar tekrar oluşmaz, güncellenir.

import bcrypt from "bcryptjs";
import { prisma, dbForClub } from "../lib/tenant-db";
import { ClubPlan, Role } from "../lib/constants";

// Tüm demo kullanıcıların şifresi (SADECE geliştirme için!)
const DEMO_PASSWORD = "demo1234";

async function upsertUser(username: string, name: string, passwordHash: string, isSuperAdmin = false) {
  return prisma.user.upsert({
    where: { username },
    update: { name, passwordHash, isSuperAdmin, isActive: true },
    create: { username, name, passwordHash, isSuperAdmin },
  });
}

async function main() {
  // bcrypt hash: şifrenin kendisi değil, geri çevrilemeyen özeti saklanır.
  // 10 = "cost" (hash ne kadar yavaş hesaplansın; kaba kuvvet denemelerini zorlaştırır)
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  // 1) Süper admin (platform sahibi, hiçbir kulübe üye olması gerekmez)
  await upsertUser("superadmin", "Süper Admin", passwordHash, true);

  // 2) Demo kulüp
  const club = await prisma.club.upsert({
    where: { slug: "demo" },
    update: {},
    create: { name: "Demo Satranç Kulübü", slug: "demo", city: "İstanbul", plan: ClubPlan.TRIAL },
  });
  const db = dbForClub(club.id);

  // 3) Kulüp kullanıcıları
  const admin = await upsertUser("demo.admin", "Ayşe Yönetici", passwordHash);
  const coach = await upsertUser("demo.egitmen", "Mehmet Eğitmen", passwordHash);
  const students = [
    await upsertUser("ogrenci1", "Ali Öğrenci", passwordHash),
    await upsertUser("ogrenci2", "Zeynep Öğrenci", passwordHash),
    await upsertUser("ogrenci3", "Can Öğrenci", passwordHash),
  ];
  const parent = await upsertUser("veli1", "Fatma Veli", passwordHash);

  // 4) Kulüp üyelikleri (rol burada: bir kişi farklı kulüplerde farklı rolde olabilir)
  const memberships: [string, Role][] = [
    [admin.id, Role.ADMIN],
    [coach.id, Role.COACH],
    ...students.map((s) => [s.id, Role.STUDENT] as [string, Role]),
    [parent.id, Role.PARENT],
  ];
  for (const [userId, role] of memberships) {
    await db.clubMember.upsert({
      where: { clubId_userId: { clubId: club.id, userId } },
      update: { role, isActive: true },
      create: { clubId: club.id, userId, role },
    });
  }

  // 5) Veli → ilk öğrenci
  await prisma.parentLink.upsert({
    where: { parentId_studentId: { parentId: parent.id, studentId: students[0].id } },
    update: {},
    create: { parentId: parent.id, studentId: students[0].id },
  });

  // 6) Sınıf + 3 öğrenci (Group'ta benzersiz alan yok → önce ara, yoksa oluştur)
  const groupName = "Başlangıç Sınıfı";
  const group =
    (await db.group.findFirst({ where: { name: groupName } })) ??
    (await db.group.create({
      data: { clubId: club.id, name: groupName, level: "Başlangıç", coachId: coach.id },
    }));
  for (const s of students) {
    await prisma.groupMember.upsert({
      where: { groupId_userId: { groupId: group.id, userId: s.id } },
      update: {},
      create: { groupId: group.id, userId: s.id },
    });
  }

  // 7) İki kulüplü test kullanıcısı (Faz 1.3 kulüp seçimi testi için)
  //    "coklu": Demo kulüpte öğrenci, Test Kulübü 2'de eğitmen
  const club2 = await prisma.club.upsert({
    where: { slug: "test-kulubu-2" },
    update: {},
    create: { name: "Test Kulübü 2", slug: "test-kulubu-2", city: "Ankara", plan: ClubPlan.TRIAL },
  });
  const multi = await upsertUser("coklu", "Deniz İkiKulüp", passwordHash);
  for (const [c, role] of [
    [club, Role.STUDENT],
    [club2, Role.COACH],
  ] as const) {
    await dbForClub(c.id).clubMember.upsert({
      where: { clubId_userId: { clubId: c.id, userId: multi.id } },
      update: { role, isActive: true },
      create: { clubId: c.id, userId: multi.id, role },
    });
  }

  console.log("✔ Seed tamam. Kulüpler:", club.name, "+", club2.name);
  console.log("  Kullanıcılar: superadmin, demo.admin, demo.egitmen, ogrenci1-3, veli1, coklu (2 kulüp)");
  console.log("  Hepsinin şifresi:", DEMO_PASSWORD);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

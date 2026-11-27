// lib/demo.ts — Tanıtım sayfası demo talepleri (herkese açık form → süper admin görür)
import { prisma } from "./tenant-db";
import { DemoStatus } from "./constants";
import type { Result } from "./members";

const fail = (error: string): Result => ({ ok: false, error });

// Basit hız sınırı: aynı IP'den saatte en fazla 5 talep (bellekte; sunucu yeniden başlarsa sıfırlanır)
const hits = new Map<string, number[]>();
function rateLimited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 3_600_000);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > 5;
}

export type DemoInput = {
  clubName: string; contactName: string; phone: string; email: string; city: string;
  studentCount: string; message: string; kvkk: boolean;
  website: string; // bal küpü: insanlar görmez, botlar doldurur
  startedAt: number; // form açılış zamanı: 3 saniyeden hızlı gönderim bot sayılır
};

export async function createDemoRequest(input: DemoInput, ip: string): Promise<Result> {
  if (input.website || Date.now() - input.startedAt < 3000) return { ok: true, message: "Teşekkürler!" }; // bota başarı gibi görün
  if (rateLimited(ip)) return fail("Çok fazla deneme. Lütfen daha sonra tekrar deneyin.");
  const clubName = input.clubName.trim(), contactName = input.contactName.trim();
  const phone = input.phone.replace(/[^\d+ ]/g, "").trim(), email = input.email.trim().toLowerCase();
  if (clubName.length < 2 || clubName.length > 200) return fail("Kulüp adını yazın.");
  if (contactName.length < 2 || contactName.length > 200) return fail("Adınızı yazın.");
  if (!phone && !email) return fail("Size ulaşabilmemiz için telefon veya e-posta yazın.");
  if (phone && phone.replace(/\D/g, "").length < 10) return fail("Telefon numarası eksik görünüyor.");
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return fail("E-posta adresi geçersiz.");
  if (!input.kvkk) return fail("Devam etmek için aydınlatma metnini onaylayın.");
  const n = input.studentCount ? Number(input.studentCount) : null;
  if (n !== null && !(Number.isInteger(n) && n >= 0 && n <= 100_000)) return fail("Öğrenci sayısı geçersiz.");
  await prisma.demoRequest.create({
    data: {
      clubName, contactName, phone: phone || null, email: email || null,
      city: input.city.trim().slice(0, 100) || null, studentCount: n,
      message: input.message.trim().slice(0, 2000) || null, kvkkConsent: true, ip: ip.slice(0, 64),
    },
  });
  return { ok: true, message: "Talebiniz alındı! En kısa sürede sizinle iletişime geçeceğiz." };
}

export async function setDemoStatus(id: string, status: string, note: string): Promise<Result> {
  if (!(Object.values(DemoStatus) as string[]).includes(status)) return fail("Geçersiz durum.");
  await prisma.demoRequest.update({ where: { id }, data: { status, note: note.trim().slice(0, 2000) || null } });
  return { ok: true, message: "Kaydedildi." };
}

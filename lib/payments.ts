// lib/payments.ts — 10.2 Aidat takibi (dönem = "YYYY-MM")
import { dbForClub, prisma } from "./tenant-db";
import { Role } from "./constants";
import type { Result } from "./members";

const fail = (error: string): Result => ({ ok: false, error });
export const isPeriod = (p: string) => /^\d{4}-(0[1-9]|1[0-2])$/.test(p);

// Dönemi oluştur: aktif öğrencilerin hepsine (kaydı yoksa) kulübün aylık aidatıyla borç kaydı
export async function createPeriod(clubId: string, period: string): Promise<Result> {
  if (!isPeriod(period)) return fail("Dönem YYYY-AA biçiminde olmalı.");
  const club = await prisma.club.findUnique({ where: { id: clubId }, select: { monthlyFee: true } });
  if (!club?.monthlyFee) return fail("Önce Kulüp ayarlarından aylık aidat tutarını gir.");
  const db = dbForClub(clubId);
  const [students, existing] = await Promise.all([
    db.clubMember.findMany({ where: { role: Role.STUDENT, isActive: true }, select: { userId: true } }),
    db.payment.findMany({ where: { period }, select: { studentId: true } }),
  ]);
  const has = new Set(existing.map((e) => e.studentId));
  const todo = students.filter((s) => !has.has(s.userId));
  if (todo.length) await db.payment.createMany({ data: todo.map((s) => ({ clubId, studentId: s.userId, period, amount: club.monthlyFee! })) });
  return { ok: true, message: `${todo.length} öğrenci için ${period} aidatı oluşturuldu.` };
}

export async function setPaid(clubId: string, paymentId: string, paid: boolean): Promise<Result> {
  const db = dbForClub(clubId);
  if (!(await db.payment.findFirst({ where: { id: paymentId } }))) return fail("Kayıt bulunamadı.");
  await db.payment.update({ where: { id: paymentId }, data: { paidAt: paid ? new Date() : null } });
  return { ok: true, message: paid ? "Ödendi olarak işaretlendi." : "Ödenmedi olarak işaretlendi." };
}

export async function setAmount(clubId: string, paymentId: string, raw: string, note: string): Promise<Result> {
  const amount = Number(raw.replace(",", "."));
  if (!(Number.isFinite(amount) && amount >= 0 && amount < 1_000_000)) return fail("Tutar geçersiz.");
  const db = dbForClub(clubId);
  if (!(await db.payment.findFirst({ where: { id: paymentId } }))) return fail("Kayıt bulunamadı.");
  await db.payment.update({ where: { id: paymentId }, data: { amount, note: note.trim().slice(0, 500) || null } });
  return { ok: true, message: "Tutar güncellendi." };
}

// Borçlular: ödenmemiş tüm dönemlerin toplamı
export async function debtors(clubId: string) {
  const rows = await dbForClub(clubId).payment.findMany({
    where: { paidAt: null },
    select: { amount: true, period: true, student: { select: { id: true, name: true } } },
  });
  const map = new Map<string, { id: string; name: string; total: number; periods: string[] }>();
  for (const r of rows) {
    const d = map.get(r.student.id) ?? { id: r.student.id, name: r.student.name, total: 0, periods: [] };
    d.total += Number(r.amount);
    d.periods.push(r.period);
    map.set(r.student.id, d);
  }
  return [...map.values()].map((d) => ({ ...d, periods: d.periods.sort() })).sort((a, b) => b.total - a.total);
}

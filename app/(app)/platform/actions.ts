"use server";
// Süper admin işlemleri (Faz 2). HER action ilk satırda requireSuperAdmin() çağırır:
// menüde görünmemek yetki kontrolü değildir, action'lar dışarıdan da çağrılabilir.

import bcrypt from "bcryptjs";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { requireSuperAdmin } from "@/lib/auth";
import { prisma, dbForClub } from "@/lib/tenant-db";
import { ClubPlan, Role } from "@/lib/constants";
import { setDemoStatus } from "@/lib/demo";
import { checkLogo, setClubLogo } from "@/lib/logo";

export type FormState = { error?: string; success?: string; values?: Record<string, string> };

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const USERNAME_RE = /^[a-zA-Z0-9._-]{3,50}$/;

function field(formData: FormData, name: string) {
  return String(formData.get(name) ?? "").trim();
}

// ── 2.1 Kulüp oluşturma ─────────────────────────

export async function createClub(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireSuperAdmin();

  const values = {
    name: field(formData, "name"),
    slug: field(formData, "slug").toLowerCase(),
    city: field(formData, "city"),
    plan: field(formData, "plan"),
  };

  if (values.name.length < 2) return { error: "Kulüp adı en az 2 karakter olmalı.", values };
  if (values.slug.length < 3 || values.slug.length > 50 || !SLUG_RE.test(values.slug)) {
    return {
      error: "Kısa ad (slug) 3-50 karakter olmalı; sadece küçük harf, rakam ve tire (ör. kadikoy-satranc).",
      values,
    };
  }
  if (!Object.values(ClubPlan).includes(values.plan as ClubPlan)) {
    return { error: "Geçersiz plan.", values };
  }
  // Logo (isteğe bağlı): kulüp oluşturulmadan ÖNCE kontrol edilir
  const logo = formData.get("logo");
  const logoFile = logo instanceof File && logo.size > 0 ? logo : null;
  if (logoFile) {
    const c = await checkLogo(logoFile);
    if ("error" in c) return { error: c.error, values };
  }

  let clubId: string;
  try {
    const club = await prisma.club.create({
      data: {
        name: values.name,
        slug: values.slug,
        city: values.city || null,
        plan: values.plan,
      },
    });
    clubId = club.id;
  } catch (e) {
    // P2002 = benzersizlik ihlali (aynı slug zaten var)
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return { error: "Bu kısa ad (slug) başka bir kulüpte kullanılıyor.", values };
    }
    throw e;
  }
  if (logoFile) await setClubLogo(clubId, logoFile);
  // Oluşturunca doğrudan kulübün sayfasına git (yönetici atamak için)
  redirect(`/platform/${clubId}`);
}

// ── 2.2 Kulübe yönetici atama ───────────────────

export async function assignClubAdmin(
  clubId: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireSuperAdmin();

  const club = await prisma.club.findUnique({ where: { id: clubId }, select: { id: true } });
  if (!club) return { error: "Kulüp bulunamadı." };

  const mode = field(formData, "mode");
  const username = field(formData, "username");
  const values = { mode, username, name: field(formData, "name") };

  if (!USERNAME_RE.test(username)) {
    return { error: "Kullanıcı adı 3-50 karakter olmalı (harf, rakam, nokta, tire, alt çizgi).", values };
  }

  if (mode === "existing") {
    const user = await prisma.user.findUnique({
      where: { username },
      select: { id: true, name: true, isActive: true },
    });
    if (!user) return { error: `"${username}" adında bir kullanıcı yok.`, values };
    if (!user.isActive) return { error: "Bu kullanıcı pasif durumda.", values };

    // Zaten üyeyse rolü ADMIN'e çevrilir, değilse yeni üyelik açılır
    await dbForClub(clubId).clubMember.upsert({
      where: { clubId_userId: { clubId, userId: user.id } },
      update: { role: Role.ADMIN, isActive: true },
      create: { clubId, userId: user.id, role: Role.ADMIN },
    });
    refresh();
    return { success: `${user.name} kulüp yöneticisi yapıldı.` };
  }

  // mode === "new": yeni kullanıcı + yönetici üyeliği
  const password = String(formData.get("password") ?? "");
  if (values.name.length < 2) return { error: "Ad soyad en az 2 karakter olmalı.", values };
  if (password.length < 8) return { error: "Geçici şifre en az 8 karakter olmalı.", values };

  const taken = await prisma.user.findUnique({ where: { username }, select: { id: true } });
  if (taken) {
    return { error: `"${username}" kullanıcı adı alınmış. "Mevcut kullanıcı" seçeneğini kullan.`, values };
  }

  // Kullanıcı ve üyelik tek sorguda (iç içe create) → biri başarısız olursa ikisi de olmaz.
  // clubId açıkça veriliyor; üyelik sadece bu kulübe açılır.
  await prisma.user.create({
    data: {
      username,
      name: values.name,
      passwordHash: await bcrypt.hash(password, 10),
      mustChangePassword: true, // geçici şifre → ilk girişte değiştirsin
      clubMemberships: { create: { clubId, role: Role.ADMIN } },
    },
  });
  refresh();
  return { success: `${values.name} oluşturuldu ve kulüp yöneticisi yapıldı.` };
}

// ── Tanıtım sayfası demo talepleri ──────────────
export async function setDemoStatusAction(id: string, _prev: FormState, formData: FormData): Promise<FormState> {
  await requireSuperAdmin();
  const r = await setDemoStatus(id, field(formData, "status"), field(formData, "note"));
  if (!r.ok) return { error: r.error };
  refresh();
  return { success: r.message };
}

// ── 2.3 Kulübü pasif / aktif yapma ──────────────

export async function setClubActive(clubId: string, isActive: boolean) {
  await requireSuperAdmin();
  // Kulüp silinmez, sadece pasif yapılır (CLAUDE.md kural 3)
  await prisma.club.update({ where: { id: clubId }, data: { isActive } });
  refresh();
}

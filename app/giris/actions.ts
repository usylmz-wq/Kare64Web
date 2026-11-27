"use server";
// Giriş / çıkış Server Action'ları. Bu fonksiyonlar SADECE sunucuda çalışır;
// tarayıcı sadece formu gönderir, şifre kontrolü burada yapılır.

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/tenant-db";
import { createSession, deleteSession } from "@/lib/auth";
import { getUserClubs } from "@/lib/clubs";

export type LoginState = { error?: string; username?: string };

// Kullanıcı bulunamasa bile bcrypt karşılaştırması yapılır; böylece cevap süresinden
// "bu kullanıcı adı var mı" anlaşılamaz.
const DUMMY_HASH = bcrypt.hashSync("kullanici-yok", 10);

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!username || !password) {
    return { error: "Kullanıcı adı ve şifre gerekli.", username };
  }

  const user = await prisma.user.findUnique({
    where: { username },
    select: { id: true, passwordHash: true, isActive: true, isSuperAdmin: true, mustChangePassword: true },
  });
  const passwordOk = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);

  if (!user || !passwordOk) {
    return { error: "Kullanıcı adı veya şifre hatalı.", username };
  }
  if (!user.isActive) {
    return { error: "Hesabınız pasif durumda. Kulüp yöneticinizle görüşün.", username };
  }

  // Kulüp seçimi (1.3): tek kulüp → direkt gir, birden fazla → seçim ekranı
  const clubs = await getUserClubs(user.id);
  // Geçici şifreyle giriş yapan önce şifresini değiştirir; sonra "/" gerekirse kulüp seçimine yönlendirir
  const next = (path: string) => (user.mustChangePassword ? "/sifre-degistir" : path);

  if (clubs.length === 1) {
    await createSession({ userId: user.id, clubId: clubs[0].clubId, role: clubs[0].role });
    redirect(next("/"));
  }
  if (clubs.length > 1) {
    await createSession({ userId: user.id });
    redirect(next("/kulup-sec"));
  }
  // Hiç aktif kulübü yok: süper admin yine de girebilir (kulüp açmak için), diğerleri giremez
  if (!user.isSuperAdmin) {
    // 2.3: üyesi olduğu kulüp pasif yapılmışsa bunu söyle
    const inPassiveClub = await prisma.clubMember.count({
      where: { userId: user.id, isActive: true, club: { isActive: false } },
    });
    if (inPassiveClub > 0) {
      return {
        error: "Kulübünüzün hesabı şu an pasif durumda. Kulüp yöneticinizle görüşün.",
        username,
      };
    }
    return { error: "Aktif bir kulüp üyeliğiniz yok. Kulüp yöneticinizle görüşün.", username };
  }
  await createSession({ userId: user.id });
  redirect(next("/"));
}

export async function logout() {
  await deleteSession();
  redirect("/giris");
}

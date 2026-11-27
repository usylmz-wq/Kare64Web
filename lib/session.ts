// lib/session.ts
// Oturum anahtarı (JWT) oluşturma ve doğrulama.
//
// JWT = içinde { userId } gibi bilgi taşıyan, SESSION_SECRET ile İMZALANMIŞ bir metin.
// İçerik şifreli değildir (base64 ile okunabilir), bu yüzden içine gizli bilgi koyma.
// İmza sayesinde biri cookie'yi değiştirirse (ör. başka userId yazarsa) doğrulama başarısız olur.
//
// Bu dosya next/headers kullanmaz → ileride Socket.io sunucusunda (Faz 8) da kullanılabilir.

import { SignJWT, jwtVerify } from "jose";
import type { Role } from "./constants";

export const SESSION_COOKIE = "session";
export const SESSION_MAX_AGE_SEC = 60 * 60 * 24 * 7; // 7 gün

export type SessionPayload = {
  userId: string;
  // Faz 1.3'te doldurulacak: aktif kulüp ve o kulüpteki rol
  clubId?: string;
  role?: Role;
};

function getKey() {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("SESSION_SECRET .env içinde tanımlı değil");
  return new TextEncoder().encode(secret);
}

export async function encryptSession(payload: SessionPayload): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SEC}s`)
    .sign(getKey());
}

// Geçersiz, süresi dolmuş veya değiştirilmiş anahtar → null
export async function decryptSession(token: string | undefined): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify<SessionPayload>(token, getKey(), { algorithms: ["HS256"] });
    return typeof payload.userId === "string" ? payload : null;
  } catch {
    return null;
  }
}

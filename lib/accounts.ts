// lib/accounts.ts
// Kullanıcı hesabı yardımcıları: doğrulama kuralları, kullanıcı adı üretme, geçici şifre.

import { randomInt } from "node:crypto";
import { prisma } from "./tenant-db";

export const USERNAME_RE = /^[a-zA-Z0-9._-]{3,50}$/;
export const USERNAME_RULE = "Kullanıcı adı 3-50 karakter olmalı (harf, rakam, nokta, tire, alt çizgi).";
export const MIN_PASSWORD = 8;

const TR_MAP: Record<string, string> = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u" };

// "Ali Yılmaz" → "ali.yilmaz"
export function usernameBase(fullName: string) {
  const base = fullName
    .toLocaleLowerCase("tr")
    .replace(/[çğıöşü]/g, (c) => TR_MAP[c])
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, ".")
    .replace(/^\.+|\.+$/g, "")
    .slice(0, 40);
  return base.length >= 3 ? base : (base + ".uye").slice(0, 40);
}

// Veritabanında ve `taken` kümesinde olmayan bir kullanıcı adı bulur: ali.yilmaz, ali.yilmaz2, ...
export async function uniqueUsername(fullName: string, taken = new Set<string>()) {
  const base = usernameBase(fullName);
  const existing = await prisma.user.findMany({
    where: { username: { startsWith: base } },
    select: { username: true },
  });
  const used = new Set([...existing.map((u) => u.username.toLowerCase()), ...taken]);
  let candidate = base;
  for (let i = 2; used.has(candidate); i++) candidate = `${base}${i}`;
  taken.add(candidate);
  return candidate;
}

// Karışabilecek karakterler (0/O, 1/l/I) yok → çocuklara/velilere yazılı verilebilir
const PW_CHARS = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export function tempPassword(length = 10) {
  let s = "";
  for (let i = 0; i < length; i++) s += PW_CHARS[randomInt(PW_CHARS.length)];
  return s;
}

"use server";

import { refresh } from "next/cache";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/tenant-db";
import { Role, parseClubSettings, type ClubSettings } from "@/lib/constants";
import { checkLogo, removeClubLogo, setClubLogo } from "@/lib/logo";
import type { ActionState } from "../action-form";

const FEATURES =["liveGames", "payments", "parentPortal", "badges"] as const;

// 3.5 Kulüp ayarları — sadece aktif kulübün yöneticisi, sadece kendi kulübü
export async function saveClubSettings(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { clubId } = await requireRole([Role.ADMIN]);
  const s = (k: string) => String(fd.get(k) ?? "").trim();

  const name = s("name");
  const primaryColor = s("primaryColor");
  const feeRaw = s("monthlyFee").replace(",", ".");
  const logo = fd.get("logo");
  const logoFile = logo instanceof File && logo.size > 0 ? logo : null;

  if (name.length < 2) return { error: "Kulüp adı en az 2 karakter olmalı." };
  if (!/^#[0-9a-f]{6}$/i.test(primaryColor)) return { error: "Renk #RRGGBB biçiminde olmalı." };
  if (logoFile) {
    const c = await checkLogo(logoFile);
    if ("error" in c) return { error: c.error };
  }
  const monthlyFee = feeRaw === "" ? null : Number(feeRaw);
  if (monthlyFee !== null && !(Number.isFinite(monthlyFee) && monthlyFee >= 0 && monthlyFee < 1_000_000)) {
    return { error: "Aidat tutarı geçersiz." };
  }

  const club = await prisma.club.findUnique({ where: { id: clubId }, select: { settings: true } });
  // Mevcut ayarları koru, sadece özellik anahtarlarını güncelle (kural 5: parse → stringify)
  const settings: ClubSettings = { ...parseClubSettings(club?.settings) };
  for (const key of FEATURES) settings[key] = fd.get(key) === "on";

  await prisma.club.update({
    where: { id: clubId },
    data: { name, primaryColor, monthlyFee, settings: JSON.stringify(settings) },
  });
  // Logo: yeni dosya varsa değiştir, "kaldır" işaretliyse sil
  if (logoFile) await setClubLogo(clubId, logoFile);
  else if (fd.get("removeLogo") === "on") await removeClubLogo(clubId);
  refresh();
  return { success: "Ayarlar kaydedildi.", at: Date.now() };
}

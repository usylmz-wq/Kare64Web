"use server";

import { refresh } from "next/cache";
import { getViewer } from "@/lib/auth";
import { Role } from "@/lib/constants";
import { giveParentConsent } from "@/lib/kvkk";
import type { ActionState } from "../action-form";

// 11.5 Veli onayı: sadece bu öğrenciye bağlı veli verebilir (lib/kvkk.ts kontrol eder)
export async function giveConsentAction(studentId: string, _p: ActionState, fd: FormData): Promise<ActionState> {
  const v = await getViewer([Role.PARENT]);
  if (fd.get("accept") !== "on") return { error: "Onay kutusunu işaretlemelisin." };
  const r = await giveParentConsent(v.clubId, v.userId, studentId);
  if (!r.ok) return { error: r.error };
  refresh();
  return { success: r.message, at: Date.now() };
}

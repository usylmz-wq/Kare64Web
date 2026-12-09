"use server";

import { refresh } from "next/cache";
import { getViewer } from "@/lib/auth";
import { Role } from "@/lib/constants";
import { clearHonor, giveStar, setHonor, undoStar } from "@/lib/stars";
import type { Result } from "@/lib/members";
import type { ActionState } from "../action-form";

const toState = (r: Result): ActionState => {
  if (!r.ok) return { error: r.error };
  refresh();
  return { success: r.message, at: Date.now() };
};

// Yetki sunucuda: rol burada, öğrenci–sınıf ilişkisi lib/stars.ts canStar() içinde kontrol edilir
export async function giveStarAction(studentId: string, _p: ActionState, fd: FormData): Promise<ActionState> {
  const v = await getViewer([Role.ADMIN, Role.COACH]);
  return toState(await giveStar(v, studentId, String(fd.get("reason") ?? ""), String(fd.get("note") ?? "")));
}

export async function undoStarAction(starId: string): Promise<ActionState> {
  const v = await getViewer([Role.ADMIN, Role.COACH]);
  return toState(await undoStar(v, starId));
}

export async function setHonorAction(period: string, _p: ActionState, fd: FormData): Promise<ActionState> {
  const v = await getViewer([Role.ADMIN]);
  return toState(await setHonor(v, period, String(fd.get("studentId") ?? ""), String(fd.get("note") ?? "")));
}

export async function clearHonorAction(period: string): Promise<ActionState> {
  const v = await getViewer([Role.ADMIN]);
  return toState(await clearHonor(v, period));
}

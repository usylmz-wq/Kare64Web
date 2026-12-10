"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { getViewer } from "@/lib/auth";
import { Role } from "@/lib/constants";
import { addLine, deleteLine, deleteOpening, saveOpening } from "@/lib/openings";
import type { Result } from "@/lib/members";
import type { ActionState } from "../action-form";

// Kural 6: açılış kütüphanesini yönetici ve eğitmenler düzenler (öğrenci sadece görür/çalışır)
const staff = () => getViewer([Role.ADMIN, Role.COACH]);
const f = (fd: FormData, k: string) => String(fd.get(k) ?? "");
const toState = (r: Result): ActionState => {
  if (!r.ok) return { error: r.error };
  refresh();
  return { success: r.message, at: Date.now() };
};

export async function saveOpeningAction(id: string | null, _p: ActionState, fd: FormData): Promise<ActionState> {
  const v = await staff();
  return toState(await saveOpening(v.clubId, v.userId, id, f(fd, "name"), f(fd, "color"), f(fd, "level"), f(fd, "description")));
}
export async function deleteOpeningAction(id: string): Promise<ActionState> {
  const v = await staff();
  const r = await deleteOpening(v.clubId, id);
  if (!r.ok) return { error: r.error };
  redirect("/acilislar");
}
// Tarayıcıdaki ağaç editörü çağırır (form değil) → sonucu döndür
export async function addLineAction(openingId: string, moves: string): Promise<ActionState> {
  const v = await staff();
  return toState(await addLine(v.clubId, openingId, moves));
}
export async function deleteLineAction(lineId: string): Promise<ActionState> {
  const v = await staff();
  return toState(await deleteLine(v.clubId, lineId));
}

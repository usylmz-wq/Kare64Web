"use server";

import { refresh } from "next/cache";
import { requireRole } from "@/lib/auth";
import { Role } from "@/lib/constants";
import { createPeriod, setAmount, setPaid } from "@/lib/payments";
import type { Result } from "@/lib/members";
import type { ActionState } from "../action-form";

const toState = (r: Result): ActionState => {
  if (!r.ok) return { error: r.error };
  refresh();
  return { success: r.message, at: Date.now() };
};
const admin = () => requireRole([Role.ADMIN]);

export async function createPeriodAction(_p: ActionState, fd: FormData): Promise<ActionState> {
  const { clubId } = await admin();
  return toState(await createPeriod(clubId, String(fd.get("period") ?? "")));
}
export async function setPaidAction(paymentId: string, paid: boolean): Promise<ActionState> {
  const { clubId } = await admin();
  return toState(await setPaid(clubId, paymentId, paid));
}
export async function setAmountAction(paymentId: string, _p: ActionState, fd: FormData): Promise<ActionState> {
  const { clubId } = await admin();
  return toState(await setAmount(clubId, paymentId, String(fd.get("amount") ?? ""), String(fd.get("note") ?? "")));
}

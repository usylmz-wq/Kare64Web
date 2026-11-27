"use server";
// Kulüp yöneticisi: üye işlemleri. Her action önce requireRole([ADMIN]) → sadece aktif kulüp.

import { refresh } from "next/cache";
import { requireRole, getCurrentUser } from "@/lib/auth";
import { Role } from "@/lib/constants";
import { tempPassword } from "@/lib/accounts";
import {
  bulkCreateStudents,
  createMember,
  linkParent,
  resetPassword,
  unlinkParent,
  updateMember,
  type BulkCreated,
  type BulkRow,
  type Result,
} from "@/lib/members";
import { anonymizeMember } from "@/lib/kvkk";
import type { ActionState } from "../action-form";

const f = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

function toState(r: Result): ActionState {
  if (!r.ok) return { error: r.error };
  refresh();
  return { success: r.message, at: Date.now() };
}

async function admin() {
  const club = await requireRole([Role.ADMIN]);
  const user = await getCurrentUser();
  return { clubId: club.clubId, userId: user.id };
}

// 3.1
export async function addMember(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { clubId } = await admin();
  return toState(
    await createMember(clubId, {
      name: f(fd, "name"),
      username: f(fd, "username"),
      password: String(fd.get("password") ?? ""),
      role: f(fd, "role"),
      birthYear: f(fd, "birthYear"),
    }),
  );
}

// 3.2 — satırlar tarayıcıda ayrıştırılıp JSON olarak gelir, burada TEKRAR doğrulanır
export type BulkState = { error?: string; created?: BulkCreated[] };
export async function bulkAddStudents(_prev: BulkState, fd: FormData): Promise<BulkState> {
  const { clubId } = await admin();
  let rows: BulkRow[];
  try {
    const parsed = JSON.parse(String(fd.get("rows") ?? "[]"));
    if (!Array.isArray(parsed)) throw new Error();
    rows = parsed.map((r) => ({ name: String(r?.name ?? ""), birthYear: String(r?.birthYear ?? "") }));
  } catch {
    return { error: "Liste okunamadı." };
  }
  const r = await bulkCreateStudents(clubId, rows, () => tempPassword());
  if (!r.ok) return { error: r.error };
  refresh();
  return { created: r.created };
}

// Rol / durum
export async function saveMember(memberId: string, _prev: ActionState, fd: FormData): Promise<ActionState> {
  const { clubId, userId } = await admin();
  return toState(await updateMember(clubId, userId, memberId, { role: f(fd, "role") }));
}

// ActionForm'dan (prev, formData) da gelir; burada gerekmediği için parametre yazılmadı
export async function setMemberActive(memberId: string, isActive: boolean): Promise<ActionState> {
  const { clubId, userId } = await admin();
  return toState(await updateMember(clubId, userId, memberId, { isActive }));
}

// 3.3
export async function addFamilyLink(
  memberId: string,
  memberRole: string,
  _prev: ActionState,
  fd: FormData,
): Promise<ActionState> {
  const { clubId } = await admin();
  const other = f(fd, "otherId");
  if (!other) return { error: "Bir kişi seç." };
  const [parent, student] = memberRole === Role.PARENT ? [memberId, other] : [other, memberId];
  return toState(await linkParent(clubId, parent, student));
}

export async function removeFamilyLink(parentMemberId: string, studentMemberId: string): Promise<ActionState> {
  const { clubId } = await admin();
  return toState(await unlinkParent(clubId, parentMemberId, studentMemberId));
}

// 11.5 KVKK silme talebi: kişisel verileri geri dönüşsüz sil (anonimleştir)
export async function anonymizeMemberAction(memberId: string): Promise<ActionState> {
  const { clubId, userId } = await admin();
  return toState(await anonymizeMember(clubId, userId, memberId));
}

// 3.4
export async function resetMemberPassword(memberId: string, _prev: ActionState, fd: FormData): Promise<ActionState> {
  const { clubId, userId } = await admin();
  const pw = f(fd, "password") || tempPassword();
  return toState(await resetPassword(clubId, userId, memberId, pw));
}

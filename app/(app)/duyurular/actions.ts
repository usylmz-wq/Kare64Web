"use server";

import { refresh } from "next/cache";
import { getViewer } from "@/lib/auth";
import { Role } from "@/lib/constants";
import { createAnnouncement, createMaterial, deleteAnnouncement, deleteMaterial, setAnnouncementPinned } from "@/lib/content";
import type { Result } from "@/lib/members";
import { notifyClub } from "@/lib/notifications";
import type { ActionState } from "../action-form";

const f = (fd: FormData, k: string) => String(fd.get(k) ?? "");
const toState = (r: Result): ActionState => {
  if (!r.ok) return { error: r.error };
  refresh();
  return { success: r.message, at: Date.now() };
};
const staff = () => getViewer([Role.ADMIN, Role.COACH]);

// 5.1
export async function createAnnouncementAction(_p: ActionState, fd: FormData): Promise<ActionState> {
  const v = await staff();
  const r = await createAnnouncement(v, {
    title: f(fd, "title"), body: f(fd, "body"), groupId: f(fd, "groupId"), pinned: fd.get("pinned") === "on",
  });
  if (r.ok) notifyClub(v.clubId, `Duyuru: ${f(fd, "title")}`);
  return toState(r);
}
export async function pinAnnouncementAction(id: string, pinned: boolean): Promise<ActionState> {
  return toState(await setAnnouncementPinned(await staff(), id, pinned));
}
export async function deleteAnnouncementAction(id: string): Promise<ActionState> {
  return toState(await deleteAnnouncement(await staff(), id));
}

// 5.2
export async function createMaterialAction(_p: ActionState, fd: FormData): Promise<ActionState> {
  const v = await staff();
  const file = fd.get("file");
  return toState(await createMaterial(v, {
    title: f(fd, "title"), description: f(fd, "description"), groupId: f(fd, "groupId"),
    kind: f(fd, "kind"), url: f(fd, "url"), pgn: f(fd, "pgn"),
    file: file instanceof File && file.size > 0 ? file : null,
  }));
}
export async function deleteMaterialAction(id: string): Promise<ActionState> {
  return toState(await deleteMaterial(await staff(), id));
}

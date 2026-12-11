"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { getViewer } from "@/lib/auth";
import { Role } from "@/lib/constants";
import {
  addLine, deleteChapter, deleteChapterAudio, deleteLine, deleteOpening, moveChapter,
  saveChapter, saveChapterAudio, saveChapterResult, saveOpening, setChapterStars,
} from "@/lib/openings";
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

// 19.1 Bölümler
export async function saveChapterAction(openingId: string, id: string | null, _p: ActionState, fd: FormData): Promise<ActionState> {
  const v = await staff();
  return toState(await saveChapter(v.clubId, openingId, id, f(fd, "title"), f(fd, "kind"), f(fd, "pgn")));
}
export async function deleteChapterAction(openingId: string, id: string): Promise<ActionState> {
  const v = await staff();
  const r = await deleteChapter(v.clubId, id);
  if (!r.ok) return { error: r.error };
  redirect(`/acilislar/${openingId}`);
}
export async function moveChapterAction(id: string, dir: -1 | 1): Promise<ActionState> {
  const v = await staff();
  return toState(await moveChapter(v.clubId, id, dir));
}

// 19.3 Yıldızlı hamleler (eğitmen) ve Sına sonucu (öğrenci)
export async function setStarsAction(chapterId: string, plies: number[]): Promise<ActionState> {
  const v = await staff();
  return toState(await setChapterStars(v.clubId, chapterId, plies));
}
export async function saveChapterResultAction(chapterId: string, found: number[]) {
  const v = await getViewer([Role.ADMIN, Role.COACH, Role.STUDENT]);
  if (!Array.isArray(found) || found.length > 100) return { error: "Geçersiz sonuç." };
  const r = await saveChapterResult(v, chapterId, found.filter(Number.isInteger));
  if (!r.ok) return { error: r.error };
  return { best: r.best, total: r.total };
}

// 19.4 Ses kaydı (tarayıcıdaki kaydedici FormData gönderir: audio dosyası + marks JSON)
export async function saveChapterAudioAction(chapterId: string, fd: FormData): Promise<ActionState> {
  const v = await staff();
  const file = fd.get("audio");
  if (!(file instanceof File)) return { error: "Kayıt bulunamadı." };
  return toState(await saveChapterAudio(v.clubId, chapterId, file, f(fd, "marks")));
}
export async function deleteChapterAudioAction(chapterId: string): Promise<ActionState> {
  const v = await staff();
  return toState(await deleteChapterAudio(v.clubId, chapterId));
}

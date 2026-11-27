"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { getViewer } from "@/lib/auth";
import { Role } from "@/lib/constants";
import { addPuzzleToAssignment, createClubPuzzle, recordAttempt, removePuzzleFromAssignment } from "@/lib/puzzles";
import type { ActionState } from "../action-form";

// 7.2 Çözüm denemesi: tarayıcı hamleleri gönderir, sunucu chess.js ile yeniden oynatıp karar verir
export async function recordAttemptAction(puzzleId: string, played: string[], timeMs: number, gaveUp: boolean) {
  const v = await getViewer();
  if (!Array.isArray(played) || played.some((m) => typeof m !== "string")) return { ok: false as const, error: "Geçersiz." };
  return recordAttempt(v, puzzleId, played.slice(0, 30), Number(timeMs), !!gaveUp);
}

// 7.4
export async function createPuzzleAction(_p: ActionState, fd: FormData): Promise<ActionState> {
  const v = await getViewer([Role.ADMIN, Role.COACH]);
  const r = await createClubPuzzle(v, {
    fen: String(fd.get("fen") ?? ""),
    moves: String(fd.get("moves") ?? ""),
    rating: String(fd.get("rating") ?? ""),
    themes: fd.getAll("themes").map(String),
  });
  if (!r.ok) return { error: r.error };
  redirect(`/bulmacalar/${r.id}`);
}

// 7.5
export async function addAssignmentPuzzleAction(assignmentId: string, puzzleId: string): Promise<ActionState> {
  const r = await addPuzzleToAssignment(await getViewer([Role.ADMIN, Role.COACH]), assignmentId, puzzleId);
  if (!r.ok) return { error: r.error };
  refresh();
  return { success: r.message, at: Date.now() };
}

export async function removeAssignmentPuzzleAction(assignmentId: string, puzzleId: string): Promise<ActionState> {
  const r = await removePuzzleFromAssignment(await getViewer([Role.ADMIN, Role.COACH]), assignmentId, puzzleId);
  if (!r.ok) return { error: r.error };
  refresh();
  return { success: r.message, at: Date.now() };
}

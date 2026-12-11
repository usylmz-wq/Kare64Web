"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { getViewer } from "@/lib/auth";
import { Role } from "@/lib/constants";
import { addLevel, createLearnAssignment, createWorld, submitLevel } from "@/lib/learn/service";
import { LevelType, type Accept } from "@/lib/learn/types";
import { isDateKey, zonedToUtc } from "@/lib/time";
import { notifyClub } from "@/lib/notifications";
import type { ActionState } from "../action-form";

const f = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const list = (s: string) => s.split(/[\s,;]+/).map((x) => x.trim().toLowerCase()).filter(Boolean);

// Seviye bitti → sunucu yıldızı hesaplar ve kaydeder
export async function submitLevelAction(levelId: string, r: { mistakes: number; moves?: number; timeMs: number }) {
  const v = await getViewer();
  return submitLevel(v, String(levelId), { mistakes: Number(r?.mistakes), moves: Number(r?.moves), timeMs: Number(r?.timeMs) });
}

export async function createWorldAction(_p: ActionState, fd: FormData): Promise<ActionState> {
  const v = await getViewer([Role.ADMIN, Role.COACH]);
  const r = await createWorld(v, { title: f(fd, "title"), description: f(fd, "description"), icon: f(fd, "icon") });
  if (!r.ok) return { error: r.error };
  redirect(`/ogren/${r.id}`);
}

// Form alanlarından seviye verisini kur (sunucu validateLevel ile doğrular)
export async function addLevelAction(worldId: string, _p: ActionState, fd: FormData): Promise<ActionState> {
  const v = await getViewer([Role.ADMIN, Role.COACH]);
  const type = f(fd, "type");
  const fen = f(fd, "fen");
  let data: unknown;
  if (type === LevelType.FIND_SQUARE) data = { rounds: Number(f(fd, "rounds") || 10), showCoords: fd.get("showCoords") === "on" };
  else if (type === LevelType.PIECE_MOVES || type === LevelType.SAFE_SQUARE) data = { positions: [{ fen, square: f(fd, "square").toLowerCase() }] };
  else if (type === LevelType.REACH_TARGET) data = { fen, square: f(fd, "square").toLowerCase(), targets: list(f(fd, "targets")) };
  else if (type === LevelType.BEST_MOVE) {
    const moves = list(f(fd, "moves"));
    data = { positions: [{ fen, accept: (moves.length ? "exact" : f(fd, "accept")) as Accept, moves: moves.length ? moves : undefined, prompt: f(fd, "prompt") || undefined }] };
  }
  const t = f(fd, "timeLimitSec");
  const r = await addLevel(v, worldId, { title: f(fd, "title"), stage: Number(f(fd, "stage")), type, data, timeLimitSec: t ? Number(t) : null });
  if (!r.ok) return { error: r.error };
  refresh();
  return { success: r.message, at: Date.now() };
}

// 13.4 Dünyayı sınıfa ödev olarak ver
export async function assignWorldAction(_p: ActionState, fd: FormData): Promise<ActionState> {
  const v = await getViewer([Role.ADMIN, Role.COACH]);
  const due = f(fd, "dueDate");
  const r = await createLearnAssignment(v, {
    worldId: f(fd, "worldId"), groupId: f(fd, "groupId"),
    dueAt: due && isDateKey(due) ? zonedToUtc(due, "23:59", v.tz) : null,
  });
  if (!r.ok) return { error: r.error };
  notifyClub(v.clubId, "Yeni öğrenme yolu ödevi");
  redirect(`/odevler/${r.id}`);
}

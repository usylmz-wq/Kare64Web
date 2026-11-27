"use server";

import { getViewer } from "@/lib/auth";
import { answerRush, startRush } from "@/lib/rush";

// 12.2 Bulmaca Yarışı — tarayıcı bu iki action'ı doğrudan çağırır
export async function startRushAction(mode: string) {
  const v = await getViewer();
  return startRush(v.clubId, v.userId, String(mode));
}

export async function answerRushAction(runId: string, puzzleId: string, played: string[], timeUp = false) {
  const v = await getViewer();
  return answerRush(v.clubId, v.userId, String(runId), String(puzzleId), Array.isArray(played) ? played.slice(0, 30).map(String) : [], timeUp === true);
}

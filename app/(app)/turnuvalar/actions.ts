"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { getViewer } from "@/lib/auth";
import { createTournament, finishTournament, register, setPairingResult, startNextRound, unregister } from "@/lib/tournament/service";
import type { Result } from "@/lib/members";
import { notifyClub } from "@/lib/notifications";
import { addGuest, decideApplication, deleteApplication, setPublicSettings } from "@/lib/tournament/open";
import type { ActionState } from "../action-form";

const f = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const toState = (r: Result): ActionState => {
  if (!r.ok) return { error: r.error };
  refresh();
  return { success: r.message, at: Date.now() };
};

export async function createTournamentAction(_p: ActionState, fd: FormData): Promise<ActionState> {
  const v = await getViewer();
  const r = await createTournament(v, v.tz, {
    name: f(fd, "name"), format: f(fd, "format"), roundCount: f(fd, "roundCount"), initialMin: f(fd, "initialMin"),
    incrementSec: f(fd, "incrementSec"), isOnline: fd.get("isOnline") === "on", isRated: fd.get("isRated") === "on",
    startDate: f(fd, "startDate"), startTime: f(fd, "startTime"),
  });
  if (!r.ok) return { error: r.error };
  notifyClub(v.clubId, `Turnuva kaydı açık: ${f(fd, "name")}`);
  redirect(`/turnuvalar/${r.id}`);
}

export async function registerSelfAction(tournamentId: string): Promise<ActionState> {
  const v = await getViewer();
  return toState(await register(v, tournamentId, v.userId));
}
export async function addPlayerAction(tournamentId: string, _p: ActionState, fd: FormData): Promise<ActionState> {
  const v = await getViewer();
  const userId = f(fd, "userId");
  if (!userId) return { error: "Oyuncu seç." };
  return toState(await register(v, tournamentId, userId));
}
export async function removePlayerAction(tournamentId: string, userId: string): Promise<ActionState> {
  return toState(await unregister(await getViewer(), tournamentId, userId));
}
export async function startRoundAction(tournamentId: string): Promise<ActionState> {
  const v = await getViewer();
  const r = await startNextRound(v, tournamentId);
  if (r.ok) notifyClub(v.clubId, `Turnuva: ${r.message}`); // oyuncuların zili + lobi yönlendirmesi
  return toState(r);
}
export async function setResultAction(pairingId: string, _p: ActionState, fd: FormData): Promise<ActionState> {
  return toState(await setPairingResult(await getViewer(), pairingId, f(fd, "result")));
}
// ── Faz 15: misafir oyuncu, açık sayfa, başvurular ──
export async function addGuestAction(tournamentId: string, _p: ActionState, fd: FormData): Promise<ActionState> {
  return toState(await addGuest(await getViewer(), tournamentId, {
    name: f(fd, "name"), birthYear: f(fd, "birthYear"), clubName: f(fd, "clubName"), ukdRating: f(fd, "ukdRating"),
  }));
}
export async function publicSettingsAction(tournamentId: string, _p: ActionState, fd: FormData): Promise<ActionState> {
  return toState(await setPublicSettings(await getViewer(), tournamentId, {
    isPublic: fd.get("isPublic") === "on", showFullNames: fd.get("showFullNames") === "on", publicNote: f(fd, "publicNote"),
  }));
}
export async function decideApplicationAction(applicationId: string, approve: boolean): Promise<ActionState> {
  return toState(await decideApplication(await getViewer(), applicationId, approve));
}
export async function deleteApplicationAction(applicationId: string): Promise<ActionState> {
  return toState(await deleteApplication(await getViewer(), applicationId));
}

export async function finishTournamentAction(tournamentId: string): Promise<ActionState> {
  return toState(await finishTournament(await getViewer(), tournamentId));
}

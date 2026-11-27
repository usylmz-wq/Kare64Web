"use server";
// Herkese açık turnuva başvurusu (giriş gerekmez). Koruma: bal küpü, süre kontrolü, IP hız sınırı.
import { headers } from "next/headers";
import { applyToTournament } from "@/lib/tournament/open";

export type ApplyState = { error?: string; success?: string };

export async function applyAction(tournamentId: string, _p: ApplyState, fd: FormData): Promise<ApplyState> {
  const h = await headers();
  const ip = (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "yerel").trim();
  const s = (k: string) => String(fd.get(k) ?? "");
  const r = await applyToTournament(String(tournamentId), {
    name: s("name"), birthYear: s("birthYear"), clubName: s("clubName"), ukdRating: s("ukdRating"),
    parentName: s("parentName"), phone: s("phone"), email: s("email"), kvkk: fd.get("kvkk") === "on",
    website: s("website"), startedAt: Number(s("startedAt")) || 0,
  }, ip);
  return r.ok ? { success: r.message } : { error: r.error };
}

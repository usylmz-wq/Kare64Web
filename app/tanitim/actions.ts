"use server";
// Herkese açık: giriş gerekmez. Koruma: bal küpü alanı, süre kontrolü, IP başına hız sınırı.
import { headers } from "next/headers";
import { createDemoRequest } from "@/lib/demo";

export type DemoState = { error?: string; success?: string };

export async function submitDemoAction(_p: DemoState, fd: FormData): Promise<DemoState> {
  const h = await headers();
  const ip = (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "yerel").trim();
  const s = (k: string) => String(fd.get(k) ?? "");
  const r = await createDemoRequest(
    {
      clubName: s("clubName"), contactName: s("contactName"), phone: s("phone"), email: s("email"), city: s("city"),
      studentCount: s("studentCount"), message: s("message"), kvkk: fd.get("kvkk") === "on",
      website: s("website"), startedAt: Number(s("startedAt")) || 0,
    },
    ip,
  );
  return r.ok ? { success: r.message } : { error: r.error };
}

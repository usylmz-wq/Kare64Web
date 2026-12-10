"use server";

import { redirect } from "next/navigation";
import { getViewer } from "@/lib/auth";
import { Role } from "@/lib/constants";
import { createSimul } from "@/lib/simuls";
import type { ActionState } from "../action-form";

// Kural 6: yetki sunucuda — simultaneyi yönetici ve eğitmen açar (createSimul öğrencilerin sınıfını da kontrol eder)
export async function createSimulAction(_p: ActionState, fd: FormData): Promise<ActionState> {
  const v = await getViewer([Role.ADMIN, Role.COACH]);
  const r = await createSimul(v, {
    name: String(fd.get("name") ?? ""),
    hostColor: String(fd.get("hostColor") ?? "w"),
    studentIds: fd.getAll("students").map(String),
    minutes: Number(fd.get("minutes") ?? 0),
    incrementSec: Number(fd.get("incrementSec") ?? 0),
  });
  if (!r.ok) return { error: r.error };
  redirect(`/simultane/${r.id}`);
}

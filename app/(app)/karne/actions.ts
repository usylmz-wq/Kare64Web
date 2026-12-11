"use server";

import { refresh } from "next/cache";
import { getViewer } from "@/lib/auth";
import { Role } from "@/lib/constants";
import { canViewStudent } from "@/lib/badges";
import { saveReportNote } from "@/lib/report-card";
import type { ActionState } from "../action-form";

// Kural 6: görüşü sadece öğrenciyi görebilen yönetici/eğitmen yazar (eğitmen → kendi sınıflarındaki öğrenci)
export async function saveReportNoteAction(studentId: string, term: string, _p: ActionState, fd: FormData): Promise<ActionState> {
  const v = await getViewer([Role.ADMIN, Role.COACH]);
  if (!(await canViewStudent(v, studentId))) return { error: "Öğrenci bulunamadı." };
  const r = await saveReportNote(v, studentId, term, String(fd.get("text") ?? ""));
  if (!r.ok) return { error: r.error };
  refresh();
  return { success: r.message, at: Date.now() };
}

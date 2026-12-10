"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { getViewer } from "@/lib/auth";
import { Role } from "@/lib/constants";
import { createAssignment, deleteAssignment, gradeSubmission, submitAssignment } from "@/lib/assignments";
import { completeStep } from "@/lib/course-assignments";
import type { Result } from "@/lib/members";
import { notifyClub } from "@/lib/notifications";
import type { ActionState } from "../action-form";

const f = (fd: FormData, k: string) => String(fd.get(k) ?? "");
const file = (fd: FormData) => {
  const x = fd.get("file");
  return x instanceof File && x.size > 0 ? x : null;
};
const toState = (r: Result): ActionState => {
  if (!r.ok) return { error: r.error };
  refresh();
  return { success: r.message, at: Date.now() };
};

// 6.1
export async function createAssignmentAction(_p: ActionState, fd: FormData): Promise<ActionState> {
  const v = await getViewer([Role.ADMIN, Role.COACH]);
  const r = await createAssignment(v, v.tz, {
    title: f(fd, "title"), description: f(fd, "description"), groupId: f(fd, "groupId"), type: f(fd, "type"),
    dueDate: f(fd, "dueDate"), dueTime: f(fd, "dueTime"), maxScore: f(fd, "maxScore"), file: file(fd),
  });
  if (!r.ok) return { error: r.error };
  notifyClub(v.clubId, `Yeni ödev: ${f(fd, "title")}`);
  redirect(`/odevler/${r.id}`);
}

export async function deleteAssignmentAction(id: string): Promise<ActionState> {
  const r = await deleteAssignment(await getViewer([Role.ADMIN, Role.COACH]), id);
  if (!r.ok) return { error: r.error };
  redirect("/odevler");
}

// 6.2
export async function submitAssignmentAction(id: string, _p: ActionState, fd: FormData): Promise<ActionState> {
  const v = await getViewer([Role.STUDENT]);
  return toState(await submitAssignment(v, id, { content: f(fd, "content"), pgn: f(fd, "pgn"), file: file(fd) }));
}

// 6.3
export async function gradeAction(submissionId: string, _p: ActionState, fd: FormData): Promise<ActionState> {
  const v = await getViewer([Role.ADMIN, Role.COACH]);
  return toState(await gradeSubmission(v, submissionId, { score: f(fd, "score"), feedback: f(fd, "feedback") }));
}

// 18.1 Müfredat ödevinde bir bölüm bitti (oynatıcı çağırır). Kontrol sunucuda: öğrenci mi, ödev onun mu, soru doğru mu.
export async function completeStepAction(assignmentId: string, stepId: string, moves: string[]): Promise<{ error?: string }> {
  const v = await getViewer([Role.STUDENT]);
  const r = await completeStep(v, String(assignmentId), String(stepId), Array.isArray(moves) ? moves.map(String) : []);
  return r.ok ? {} : { error: r.error };
}

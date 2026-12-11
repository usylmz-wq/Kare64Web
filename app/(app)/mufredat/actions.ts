"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { getViewer } from "@/lib/auth";
import { Role } from "@/lib/constants";
import {
  deleteCourse, deleteCourseLesson, deleteStep, deleteStepAudio, findCourseLesson, linkLesson, moveCourse, moveCourseLesson, moveStep,
  saveCourse, saveCourseLesson, saveStep, saveStepAudio,
} from "@/lib/courses";
import { canManage, findLesson } from "@/lib/groups";
import { createCourseAssignment } from "@/lib/course-assignments";
import type { Result } from "@/lib/members";
import type { ActionState } from "../action-form";

// Kural 6: müfredatı sadece yönetici ve eğitmenler düzenler (sunucuda kontrol)
const staff = () => getViewer([Role.ADMIN, Role.COACH]);
const f = (fd: FormData, k: string) => String(fd.get(k) ?? "");
const toState = (r: Result): ActionState => {
  if (!r.ok) return { error: r.error };
  refresh();
  return { success: r.message, at: Date.now() };
};

export async function saveCourseAction(id: string | null, _p: ActionState, fd: FormData): Promise<ActionState> {
  const v = await staff();
  return toState(await saveCourse(v.clubId, v.userId, id, f(fd, "title"), f(fd, "description")));
}
export async function deleteCourseAction(id: string): Promise<ActionState> {
  const v = await staff();
  const r = await deleteCourse(v.clubId, id);
  if (!r.ok) return { error: r.error };
  redirect("/mufredat");
}
export async function moveCourseAction(id: string, dir: -1 | 1) {
  const v = await staff();
  await moveCourse(v.clubId, id, dir);
  refresh();
}

export async function saveCourseLessonAction(courseId: string, id: string | null, _p: ActionState, fd: FormData): Promise<ActionState> {
  const v = await staff();
  return toState(await saveCourseLesson(v.clubId, courseId, id, f(fd, "title"), f(fd, "description")));
}
export async function deleteCourseLessonAction(id: string): Promise<ActionState> {
  const v = await staff();
  const l = await findCourseLesson(v.clubId, id);
  const r = await deleteCourseLesson(v.clubId, id);
  if (!r.ok) return { error: r.error };
  redirect(`/mufredat/${l!.courseId}`);
}
export async function moveCourseLessonAction(id: string, dir: -1 | 1) {
  const v = await staff();
  await moveCourseLesson(v.clubId, id, dir);
  refresh();
}

export async function saveStepAction(courseLessonId: string, id: string | null, _p: ActionState, fd: FormData): Promise<ActionState> {
  const v = await staff();
  const r = await saveStep(v.clubId, courseLessonId, id, {
    type: f(fd, "type"), title: f(fd, "title"), text: f(fd, "text"), fen: f(fd, "fen"), moves: f(fd, "moves"), data: f(fd, "data"),
  });
  if (!r.ok) return { error: r.error };
  // Kaydedince editörü kapat (düzenleme modundan çık)
  redirect(`/mufredat/ders/${courseLessonId}`);
}
export async function deleteStepAction(id: string): Promise<ActionState> {
  const v = await staff();
  return toState(await deleteStep(v.clubId, id));
}
export async function moveStepAction(id: string, dir: -1 | 1) {
  const v = await staff();
  await moveStep(v.clubId, id, dir);
  refresh();
}

// Ders programındaki derse müfredat dersi bağla: sadece o sınıfın eğitmeni ya da yönetici
export async function linkLessonAction(lessonId: string, _p: ActionState, fd: FormData): Promise<ActionState> {
  const v = await staff();
  const lesson = await findLesson(v.clubId, lessonId);
  if (!lesson || !canManage({ userId: v.userId, role: v.role }, lesson.group)) return { error: "Bu dersi düzenleme yetkin yok." };
  return toState(await linkLesson(v.clubId, lessonId, f(fd, "courseLessonId") || null));
}

// 18.1 Müfredat dersini sınıfa ödev olarak ver (createCourseAssignment sınıf yetkisini de kontrol eder)
export async function assignCourseLessonAction(courseLessonId: string, _p: ActionState, fd: FormData): Promise<ActionState> {
  const v = await staff();
  const r = await createCourseAssignment(v, v.tz, { courseLessonId, groupId: f(fd, "groupId"), dueDate: f(fd, "dueDate"), dueTime: f(fd, "dueTime") });
  if (!r.ok) return { error: r.error };
  redirect(`/odevler/${r.id}`);
}

// 20.2 Anlatım bölümünün ses kaydı
export async function saveStepAudioAction(stepId: string, fd: FormData): Promise<ActionState> {
  const v = await staff();
  const file = fd.get("audio");
  if (!(file instanceof File)) return { error: "Kayıt bulunamadı." };
  return toState(await saveStepAudio(v.clubId, stepId, file, f(fd, "marks")));
}
export async function deleteStepAudioAction(stepId: string): Promise<ActionState> {
  const v = await staff();
  return toState(await deleteStepAudio(v.clubId, stepId));
}

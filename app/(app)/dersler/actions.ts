"use server";

// 23.3 Ders oturumu eylemleri. Kural 6: yetki sunucuda — ders bu kulüpte olmalı ve kullanıcı sınıfı yönetebilmeli.
import { refresh } from "next/cache";
import { getViewer } from "@/lib/auth";
import { Role } from "@/lib/constants";
import { createCourseAssignment } from "@/lib/course-assignments";
import { canManage, findLesson } from "@/lib/groups";
import { reopenLesson, saveLessonSession, type SessionInput } from "@/lib/lesson-session";
import { addDays, toDateKey } from "@/lib/time";
import type { ActionState } from "../action-form";

async function managedLesson(lessonId: string) {
  const v = await getViewer([Role.ADMIN, Role.COACH]);
  const lesson = await findLesson(v.clubId, lessonId);
  if (!lesson || !canManage({ userId: v.userId, role: v.role }, lesson.group)) return null;
  return { v, lesson };
}

const done = (r: { ok: true; message: string } | { ok: false; error: string }): ActionState => {
  if (!r.ok) return { error: r.error };
  refresh();
  return { success: r.message, at: Date.now() };
};

export async function saveSessionAction(lessonId: string, input: SessionInput, complete: boolean): Promise<ActionState> {
  const m = await managedLesson(lessonId);
  if (!m) return { error: "Bu dersi düzenleme yetkin yok." };
  // İstemciden gelen veriyi şekil olarak da doğrula
  const safe: SessionInput = {
    courseLessonId: typeof input?.courseLessonId === "string" && input.courseLessonId ? input.courseLessonId : null,
    notes: typeof input?.notes === "string" ? input.notes : "",
    rows: Array.isArray(input?.rows)
      ? input.rows.slice(0, 300).map((r) => ({
          studentId: String(r?.studentId ?? ""),
          status: typeof r?.status === "string" ? r.status : null,
          note: typeof r?.note === "string" ? r.note : "",
        }))
      : [],
  };
  return done(await saveLessonSession(m.v.clubId, lessonId, safe, complete === true));
}

export async function reopenLessonAction(lessonId: string): Promise<ActionState> {
  const m = await managedLesson(lessonId);
  if (!m) return { error: "Bu dersi düzenleme yetkin yok." };
  return done(await reopenLesson(m.v.clubId, lessonId));
}

// Konuyu tek tıkla sınıfa ödev ver (son tarih: bir hafta sonra)
export async function assignTopicAction(lessonId: string, courseLessonId: string): Promise<ActionState> {
  const m = await managedLesson(lessonId);
  if (!m) return { error: "Bu sınıfa ödev verme yetkin yok." };
  const due = addDays(toDateKey(new Date(), m.v.tz), 7);
  return done(await createCourseAssignment(m.v, m.v.tz, { courseLessonId, groupId: m.lesson.groupId, dueDate: due, dueTime: "" }));
}

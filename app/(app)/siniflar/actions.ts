"use server";
// Faz 4 action'ları. Yönetici her sınıfı, eğitmen sadece kendi sınıfını yönetir (canManage).

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser, requireRole } from "@/lib/auth";
import { Role } from "@/lib/constants";
import type { Result } from "@/lib/members";
import {
  addStudent,
  canManage,
  createRecurringLessons,
  deleteGroup,
  deleteLesson,
  findGroup,
  findLesson,
  markAllPresent,
  moveStudent,
  removeStudent,
  saveGroup,
  startLessonNow,
  setAttendance,
  updateLesson,
} from "@/lib/groups";
import { setGroupCourses, setManyGroupCourses } from "@/lib/group-courses";
import type { ActionState } from "../action-form";

const f = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const toState = (r: Result): ActionState => {
  if (!r.ok) return { error: r.error };
  refresh();
  return { success: r.message, at: Date.now() };
};

async function staff() {
  const club = await requireRole([Role.ADMIN, Role.COACH]);
  const user = await getCurrentUser();
  return { clubId: club.clubId, tz: club.timezone, actor: { userId: user.id, role: club.role } };
}

// Sınıfı yönetme yetkisi yoksa null (eğitmen başkasının sınıfına dokunamaz)
async function managedGroup(groupId: string) {
  const s = await staff();
  const group = await findGroup(s.clubId, groupId);
  if (!group || !canManage(s.actor, group)) return null;
  return { ...s, group };
}

// ── 4.1 (sadece yönetici) ──
export async function createGroupAction(_p: ActionState, fd: FormData): Promise<ActionState> {
  const { clubId } = await requireRole([Role.ADMIN]);
  return toState(await saveGroup(clubId, null, {
    name: f(fd, "name"), level: f(fd, "level"), description: f(fd, "description"), coachId: f(fd, "coachId"),
    capacity: f(fd, "capacity"), primaryCourseId: f(fd, "primaryCourseId"),
  }));
}

export async function updateGroupAction(groupId: string, _p: ActionState, fd: FormData): Promise<ActionState> {
  const { clubId } = await requireRole([Role.ADMIN]);
  return toState(await saveGroup(clubId, groupId, {
    name: f(fd, "name"), level: f(fd, "level"), description: f(fd, "description"), coachId: f(fd, "coachId"),
    capacity: f(fd, "capacity"), active: fd.get("isActive") === "on",
  }));
}

// ── 23.1 Müfredat ataması (sadece yönetici) ──
export async function setGroupCoursesAction(groupId: string, _p: ActionState, fd: FormData): Promise<ActionState> {
  const { clubId } = await requireRole([Role.ADMIN]);
  return toState(await setGroupCourses(clubId, groupId, fd.getAll("courseId").map(String), f(fd, "primaryId") || null));
}

// Toplu atama: alanlar "c:<sınıfId>" (seçili müfredatlar) ve "p:<sınıfId>" (ana müfredat); "g" = sayfadaki sınıflar
export async function saveCourseMatrixAction(_p: ActionState, fd: FormData): Promise<ActionState> {
  const { clubId } = await requireRole([Role.ADMIN]);
  const rows = fd.getAll("g").map(String).map((groupId) => ({
    groupId,
    courseIds: fd.getAll(`c:${groupId}`).map(String),
    primaryId: f(fd, `p:${groupId}`) || null,
  }));
  return toState(await setManyGroupCourses(clubId, rows));
}

export async function deleteGroupAction(groupId: string): Promise<ActionState> {
  const { clubId } = await requireRole([Role.ADMIN]);
  const r = await deleteGroup(clubId, groupId);
  if (!r.ok) return { error: r.error };
  redirect("/siniflar");
}

// ── 4.2 ──
export async function addStudentAction(groupId: string, _p: ActionState, fd: FormData): Promise<ActionState> {
  const g = await managedGroup(groupId);
  if (!g) return { error: "Bu sınıfı yönetme yetkin yok." };
  const userId = f(fd, "userId");
  if (!userId) return { error: "Öğrenci seç." };
  return toState(await addStudent(g.clubId, groupId, userId));
}

export async function removeStudentAction(groupId: string, userId: string): Promise<ActionState> {
  const g = await managedGroup(groupId);
  if (!g) return { error: "Bu sınıfı yönetme yetkin yok." };
  return toState(await removeStudent(g.clubId, groupId, userId));
}

export async function moveStudentAction(groupId: string, userId: string, _p: ActionState, fd: FormData): Promise<ActionState> {
  const g = await managedGroup(groupId);
  const toId = f(fd, "toGroupId");
  const target = toId ? await managedGroup(toId) : null; // hedef sınıfı da yönetebilmeli
  if (!g || !target) return { error: "Bu sınıflar arasında taşıma yetkin yok." };
  return toState(await moveStudent(g.clubId, groupId, toId, userId));
}

// ── 4.3 ──
export async function createLessonsAction(_p: ActionState, fd: FormData): Promise<ActionState> {
  const g = await managedGroup(f(fd, "groupId"));
  if (!g) return { error: "Bu sınıf için ders oluşturma yetkin yok." };
  return toState(await createRecurringLessons(g.clubId, g.tz, {
    groupId: g.group.id, weekday: f(fd, "weekday"), time: f(fd, "time"), durationMin: f(fd, "durationMin"),
    startDate: f(fd, "startDate"), weeks: f(fd, "weeks"), topic: f(fd, "topic"),
  }));
}

async function managedLesson(lessonId: string) {
  const s = await staff();
  const lesson = await findLesson(s.clubId, lessonId);
  if (!lesson || !canManage(s.actor, lesson.group)) return null;
  return { ...s, lesson };
}

export async function updateLessonAction(lessonId: string, _p: ActionState, fd: FormData): Promise<ActionState> {
  const l = await managedLesson(lessonId);
  if (!l) return { error: "Bu dersi düzenleme yetkin yok." };
  return toState(await updateLesson(l.clubId, lessonId, f(fd, "topic"), f(fd, "notes")));
}

export async function deleteLessonAction(lessonId: string): Promise<ActionState> {
  const l = await managedLesson(lessonId);
  if (!l) return { error: "Bu dersi silme yetkin yok." };
  const r = await deleteLesson(l.clubId, lessonId);
  if (!r.ok) return { error: r.error };
  redirect("/ders-programi");
}

// ── 4.4 Yoklama: tek tık (form: name="status" value="PRESENT" ...) ──
export async function setAttendanceAction(lessonId: string, studentId: string, fd: FormData): Promise<void> {
  const l = await managedLesson(lessonId);
  if (!l) return;
  await setAttendance(l.clubId, lessonId, studentId, f(fd, "status"));
  refresh();
}

export async function markAllPresentAction(lessonId: string): Promise<void> {
  const l = await managedLesson(lessonId);
  if (!l) return;
  await markAllPresent(l.clubId, lessonId);
  refresh();
}

// 23.2 Sınıf sayfasından "Dersi şimdi başlat" → ders sayfasına git
export async function startLessonAction(groupId: string, _p: ActionState, fd: FormData): Promise<ActionState> {
  const g = await managedGroup(groupId);
  if (!g) return { error: "Bu sınıfta ders başlatma yetkin yok." };
  const r = await startLessonNow(g.clubId, g.tz, {
    groupId,
    courseLessonId: f(fd, "courseLessonId") || null,
    durationMin: f(fd, "durationMin"),
    weeks: fd.get("weekly") === "on" ? Number(f(fd, "weeks") || 12) : 0,
  });
  if (!r.ok) return { error: r.error };
  redirect(`/dersler/${r.lessonId}`);
}

"use server";

import { redirect } from "next/navigation";
import { createSession, requireSession } from "@/lib/auth";
import { getUserClubs } from "@/lib/clubs";

// Formdan gelen clubId'ye GÜVENME: kullanıcının gerçekten o kulübün aktif üyesi olduğunu
// veritabanından kontrol et. Rol de formdan değil, veritabanından alınır.
export async function selectClub(clubId: string) {
  const session = await requireSession();
  const club = (await getUserClubs(session.userId)).find((c) => c.clubId === clubId);
  if (!club) redirect("/kulup-sec");

  await createSession({ userId: session.userId, clubId: club.clubId, role: club.role });
  redirect("/");
}

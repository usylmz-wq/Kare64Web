import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { requireSession } from "@/lib/auth";
import { getUserClubs } from "@/lib/clubs";
import { RoleLabel } from "@/lib/constants";
import { selectClub } from "./actions";
import { logout } from "../giris/actions";

export const metadata: Metadata = { title: "Kulüp seç — Kare64" };

export default function SelectClubPage() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        <h1 className="text-center text-2xl font-semibold">Kulüp seç</h1>
        <p className="mt-1 mb-6 text-center text-sm text-zinc-500">
          Hangi kulübün paneline girmek istiyorsun?
        </p>
        <Suspense fallback={<p className="text-center text-zinc-500">Yükleniyor…</p>}>
          <ClubList />
        </Suspense>
      </div>
    </main>
  );
}

async function ClubList() {
  const session = await requireSession();
  const clubs = await getUserClubs(session.userId);
  if (clubs.length === 0) redirect("/");

  return (
    <div className="flex flex-col gap-3">
      {clubs.map((club) => {
        const isCurrent = club.clubId === session.clubId;
        return (
          // bind: hangi kulübün seçildiğini action'a iletir (sunucuda yine kontrol edilir)
          <form key={club.clubId} action={selectClub.bind(null, club.clubId)}>
            <button
              type="submit"
              className={`flex w-full items-center justify-between rounded-xl border p-4 text-left transition hover:border-zinc-900 hover:bg-zinc-50 dark:hover:border-zinc-300 dark:hover:bg-zinc-900 ${
                isCurrent ? "border-zinc-900 dark:border-zinc-300" : "border-zinc-200 dark:border-zinc-800"
              }`}
            >
              <span>
                <span className="block font-medium">{club.name}</span>
                {club.city && <span className="block text-sm text-zinc-500">{club.city}</span>}
              </span>
              <span className="flex flex-col items-end gap-1">
                <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-medium dark:bg-zinc-800">
                  {RoleLabel[club.role]}
                </span>
                {isCurrent && <span className="text-xs text-zinc-500">Şu anki</span>}
              </span>
            </button>
          </form>
        );
      })}
      <form action={logout} className="mt-3 text-center">
        <button type="submit" className="text-sm text-zinc-500 underline-offset-4 hover:underline">
          Çıkış yap
        </button>
      </form>
    </div>
  );
}

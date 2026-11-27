import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Yetkisiz erişim — Kare64" };

// requireRole / requireSuperAdmin yetkisi olmayan kullanıcıyı buraya gönderir
export default function ForbiddenPage() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm text-center">
        <p className="text-5xl font-semibold text-zinc-300 dark:text-zinc-700">403</p>
        <h1 className="mt-3 text-xl font-semibold">Bu sayfayı görme yetkin yok</h1>
        <p className="mt-2 text-sm text-zinc-500">
          Bu sayfa farklı bir rol için. Yanlış olduğunu düşünüyorsan kulüp yöneticinle görüş.
        </p>
        <Link
          href="/"
          className="mt-6 inline-block rounded-lg bg-zinc-900 px-4 py-2.5 font-medium text-white transition hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
        >
          Ana sayfaya dön
        </Link>
      </div>
    </main>
  );
}

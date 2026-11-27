import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { ChangePasswordForm } from "./change-password-form";

export const metadata: Metadata = { title: "Şifre değiştir — Kare64" };

export default function ChangePasswordPage() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        <h1 className="text-center text-2xl font-semibold">Şifre değiştir</h1>
        <Suspense fallback={<div className="h-5" />}>
          <Intro />
        </Suspense>
        <div className="rounded-xl border border-zinc-200 p-6 shadow-sm dark:border-zinc-800">
          <ChangePasswordForm />
        </div>
      </div>
    </main>
  );
}

async function Intro() {
  const user = await getCurrentUser();
  return user.mustChangePassword ? (
    <p className="mt-1 mb-6 text-center text-sm text-amber-700 dark:text-amber-400">
      Hesabın geçici şifreyle açıldı. Devam etmek için kendi şifreni belirle.
    </p>
  ) : (
    <p className="mt-1 mb-6 text-center text-sm text-zinc-500">
      <Link href="/" className="underline">← Panele dön</Link>
    </p>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Giriş — Kare64" };

export default function LoginPage() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 grid size-12 grid-cols-2 overflow-hidden rounded-lg border border-zinc-900 dark:border-zinc-100">
            <span className="bg-zinc-900 dark:bg-zinc-100" />
            <span />
            <span />
            <span className="bg-zinc-900 dark:bg-zinc-100" />
          </div>
          <h1 className="text-2xl font-semibold">Kare64</h1>
          <p className="mt-1 text-sm text-zinc-500">Satranç kulübü hesabınla giriş yap</p>
        </div>
        <div className="rounded-xl border border-zinc-200 p-6 shadow-sm dark:border-zinc-800">
          <LoginForm />
        </div>
        <p className="mt-4 text-center text-xs text-zinc-500">
          <Link href="/kvkk" className="underline">KVKK Aydınlatma Metni</Link>
        </p>
      </div>
    </main>
  );
}

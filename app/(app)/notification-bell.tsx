"use client";
// 10.5 Bildirim zili: sayaç + liste. Socket bağlıysa yeni ödev/turnuva/duyuruda anında yenilenir.

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { io } from "socket.io-client";
import type { Notification } from "@/lib/notifications";
import { markNotificationsSeen } from "./notifications-actions";

export function NotificationBell({ items, seenAt }: { items: Notification[]; seenAt: number }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const unread = items.filter((n) => n.at > seenAt || n.urgent).length;

  useEffect(() => {
    const s = io({ path: "/socket.io", transports: ["websocket"], reconnectionAttempts: 3 });
    s.on("notify", (d: { text: string }) => {
      setToast(d.text);
      router.refresh();
      setTimeout(() => setToast(null), 6000);
    });
    return () => {
      s.disconnect();
    };
  }, [router]);

  return (
    <div className="relative">
      <button
        aria-label={`Bildirimler${unread ? ` (${unread} yeni)` : ""}`}
        onClick={() => {
          setOpen((o) => !o);
          if (!open && unread) void markNotificationsSeen();
        }}
        className="relative rounded-lg p-2 hover:bg-zinc-100 dark:hover:bg-zinc-900"
      >
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        </svg>
        {unread > 0 && <span className="absolute -top-0.5 -right-0.5 grid size-5 place-items-center rounded-full bg-red-600 text-[10px] font-bold text-white">{unread}</span>}
      </button>
      {open && (
        <div className="absolute right-0 z-30 mt-2 w-80 overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-lg dark:border-zinc-800 dark:bg-zinc-950">
          <p className="border-b border-zinc-200 px-4 py-2.5 text-sm font-semibold dark:border-zinc-800">Bildirimler</p>
          {items.length === 0 ? <p className="px-4 py-4 text-sm text-zinc-500">Yeni bir şey yok.</p> : (
            <ul className="max-h-96 overflow-auto">
              {items.map((n) => (
                <li key={n.id}>
                  <Link href={n.href} onClick={() => setOpen(false)} className={`block px-4 py-2.5 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-900 ${n.urgent ? "font-semibold text-amber-700 dark:text-amber-400" : n.at > seenAt ? "font-medium" : "text-zinc-500"}`}>
                    {n.text}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {toast && (
        <div role="status" className="fixed right-4 bottom-4 z-50 max-w-sm rounded-xl bg-zinc-900 px-4 py-3 text-sm text-white shadow-lg dark:bg-zinc-100 dark:text-zinc-900">
          🔔 {toast}
        </div>
      )}
    </div>
  );
}

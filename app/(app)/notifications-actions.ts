"use server";

import { cookies } from "next/headers";
import { refresh } from "next/cache";
import { SEEN_COOKIE } from "@/lib/notifications";

// Zil açılınca: şu ana kadarki bildirimler okundu
export async function markNotificationsSeen() {
  (await cookies()).set(SEEN_COOKIE, String(Date.now()), { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 365 });
  refresh();
}

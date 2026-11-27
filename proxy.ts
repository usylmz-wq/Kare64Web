// proxy.ts (Next.js 16'da middleware.ts'nin yeni adı)
// Her istekte, sayfa çizilmeden ÖNCE çalışır. Giriş yapmamış kullanıcıyı /giris'e gönderir.
//
// Önemli: Bu sadece ilk savunma hattı. Asıl yetki kontrolü her Server Action / sayfa içinde
// requireSession() / requireRole() ile yapılır (CLAUDE.md kural 6).
// Burada veritabanına gidilmez; sadece JWT imzası ve süresi kontrol edilir (hızlı olsun diye).

import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, decryptSession } from "@/lib/session";

// Giriş yapmadan açılabilen sayfalar
// /t/<id>: herkese açık turnuva sayfası · /logo/<clubId>: kulüp logosu
const PUBLIC_PATHS = ["/giris", "/kvkk", "/tanitim", "/t", "/logo"];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isPublic = PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(p + "/"));
  if (isPublic) return NextResponse.next();

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const session = await decryptSession(token);
  if (session) return NextResponse.next();

  // Ana sayfa: giriş yapmamış ziyaretçi tanıtım sayfasını görür (adres "/" olarak kalır)
  if (pathname === "/") {
    const response = NextResponse.rewrite(new URL("/tanitim", request.url));
    if (token) response.cookies.delete(SESSION_COOKIE);
    return response;
  }

  const response = NextResponse.redirect(new URL("/giris", request.url));
  // Süresi dolmuş / bozuk cookie varsa temizle
  if (token) response.cookies.delete(SESSION_COOKIE);
  return response;
}

export const config = {
  matcher: [
    // Şunlar hariç her yol: Next.js'in statik dosyaları, resim optimizasyonu,
    // favicon ve public/ klasöründeki uzantılı dosyalar (.svg, .png ...)
    "/((?!_next/static|_next/image|favicon.ico|.*\\.[\\w]+$).*)",
  ],
};

// GET /logo/<clubId> — kulüp logosu (herkese açık: tanıtım ve açık turnuva sayfalarında da görünür)
import { readStoredFile } from "@/lib/storage";

export async function GET(_req: Request, ctx: { params: Promise<{ clubId: string }> }) {
  const { clubId } = await ctx.params;
  if (!/^[a-z0-9]+$/i.test(clubId)) return new Response("Bulunamadı", { status: 404 });
  const file = await readStoredFile("logos", clubId, "logo").catch(() => null);
  if (!file || !file.type.startsWith("image/")) return new Response("Bulunamadı", { status: 404 });
  return new Response(new Uint8Array(file.data), {
    headers: {
      "Content-Type": file.type,
      "X-Content-Type-Options": "nosniff",
      // Adres her değişiklikte ?v= ile değiştiği için uzun süre önbelleklenebilir
      "Cache-Control": "public, max-age=86400",
    },
  });
}

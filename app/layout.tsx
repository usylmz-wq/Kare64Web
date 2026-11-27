import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin", "latin-ext"], // latin-ext: ğ, ş, ı, İ gibi Türkçe harfler
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Kare64 — Satranç Kulübü",
  description: "Satranç kulüpleri için yönetim sistemi",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="tr"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning // tema betiği "dark" sınıfını sayfa çizilmeden ekleyebilir
    >
      <head>
        {/* Kullanıcı koyu temayı seçtiyse sayfa beyaz yanıp sönmeden koyu açılsın */}
        <script dangerouslySetInnerHTML={{ __html: `try{if(localStorage.getItem("tema")==="koyu")document.documentElement.classList.add("dark")}catch(e){}` }} />
      </head>
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}

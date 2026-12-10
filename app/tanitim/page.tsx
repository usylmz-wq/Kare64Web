import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { dailyPuzzle } from "@/lib/puzzles";
import { DEFAULT_TZ, toDateKey, zonedToUtc } from "@/lib/time";
import { LandingPuzzle } from "./landing-puzzle";
import { RoleTabs } from "./role-tabs";
import { DemoForm } from "./demo-form";
import { ThemeToggle } from "@/components/theme-toggle";

export const metadata: Metadata = {
  title: "Kare64 — Satranç kulüpleri için yönetim ve eğitim platformu",
  description: "Yoklama, ödev, öğrenme yolu, bulmaca, canlı oyun, turnuva, aidat ve veli paneli: satranç kulübünüz için hepsi tek yerde.",
};

// Giriş yapmamış ziyaretçi "/" adresine geldiğinde proxy.ts bu sayfayı gösterir.
export default function LandingPage() {
  return (
    <div className="flex min-h-full flex-col bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
      <Header />
      <main>
        <Hero />
        <Band id="ozellikler" eyebrow="Özellikler" title="Bir satranç kulübünün ihtiyacı olan her şey" sub="Ayrı ayrı tablolar, WhatsApp grupları ve kâğıt yoklama listeleri yerine tek bir sistem.">
          <Features />
        </Band>
        <Band muted eyebrow="Ürün" title="Gerçek ekranlardan" sub="Eğitmenin ders sırasında, öğrencinin evde kullandığı ekranlardan birkaçı.">
          <Glimpses />
        </Band>
        <Band id="roller" eyebrow="Kimin için?" title="Herkes kendi ekranını görür" sub="Yönetici, eğitmen, öğrenci ve veli aynı sistemde; her rol sadece kendisine gerekeni görür.">
          <RoleTabs />
        </Band>
        <Band muted id="nasil" eyebrow="Nasıl çalışır?" title="Üç adımda başlayın" sub="Kurulum yok, program indirmek yok. Tarayıcıdan, telefondan ya da tabletten girilir.">
          <Steps />
        </Band>
        <Band eyebrow="Güven" title="Çocukların verisi emin ellerde" sub="Öğrencilerinizin çoğu çocuk. Sistem bunu baştan hesaba katarak tasarlandı.">
          <Trust />
        </Band>
        <Band muted id="sss" eyebrow="SSS" title="Sık sorulan sorular">
          <Faq />
        </Band>
        <section id="demo" className="scroll-mt-20 px-4 py-20 sm:py-24">
          <div className="mx-auto grid max-w-6xl items-start gap-10 lg:grid-cols-[1fr_1.3fr]">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wider text-emerald-600">Ücretsiz demo</p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Kulübünüze özel bir tanıtım yapalım</h2>
              <p className="mt-4 text-lg text-zinc-600 dark:text-zinc-400">
                Formu doldurun; kulübünüzü sistemde açalım, öğrencilerinizi birlikte yükleyelim ve size kullanımı gösterelim.
                Fiyatlandırma kulübün büyüklüğüne göre belirlenir.
              </p>
              <ul className="mt-6 flex flex-col gap-2 text-zinc-700 dark:text-zinc-300">
                {["Deneme süresi boyunca tüm özellikler açık", "Mevcut öğrenci listenizi Excel'den aktarırız", "Eğitmenlerinize kısa bir kullanım eğitimi"].map((t) => (
                  <li key={t} className="flex gap-2"><span className="text-emerald-600" aria-hidden>✓</span>{t}</li>
                ))}
              </ul>
            </div>
            <DemoForm />
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}

// ── Üst menü ──
function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2 text-lg font-bold tracking-tight">
      <span className="grid size-7 grid-cols-2 overflow-hidden rounded-md border-2 border-zinc-900 dark:border-zinc-100" aria-hidden>
        <span className="bg-zinc-900 dark:bg-zinc-100" /><span /><span /><span className="bg-zinc-900 dark:bg-zinc-100" />
      </span>
      Kare64
    </Link>
  );
}

function Header() {
  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200/70 bg-white/85 backdrop-blur dark:border-zinc-800/70 dark:bg-zinc-950/85">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
        <Logo />
        <nav className="hidden items-center gap-7 text-sm font-medium text-zinc-600 md:flex dark:text-zinc-400">
          <a href="#ozellikler" className="hover:text-zinc-900 dark:hover:text-zinc-100">Özellikler</a>
          <a href="#roller" className="hover:text-zinc-900 dark:hover:text-zinc-100">Kimin için?</a>
          <a href="#nasil" className="hover:text-zinc-900 dark:hover:text-zinc-100">Nasıl çalışır?</a>
          <a href="#sss" className="hover:text-zinc-900 dark:hover:text-zinc-100">SSS</a>
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/giris" className="rounded-lg px-3 py-2 text-sm font-medium hover:bg-zinc-100 dark:hover:bg-zinc-900">Giriş yap</Link>
          <a href="#demo" className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700">Demo isteyin</a>
        </div>
      </div>
    </header>
  );
}

// ── Karşılama alanı ──
function Hero() {
  return (
    <section className="relative overflow-hidden px-4 pt-14 pb-20 sm:pt-20">
      {/* Arka planda soluk dama deseni */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 opacity-[0.04] dark:opacity-[0.07]" style={{ backgroundImage: "conic-gradient(#000 25%, transparent 0 50%, #000 0 75%, transparent 0)", backgroundSize: "48px 48px", maskImage: "radial-gradient(ellipse at top, black 30%, transparent 70%)" }} />
      <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[1.15fr_1fr]">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-sm font-medium text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300">
            ♞ Satranç kulüpleri ve okulları için
          </p>
          <h1 className="mt-5 text-4xl font-bold tracking-tight text-balance sm:text-5xl lg:text-6xl">
            Kulübünüzün bütün işi <span className="text-emerald-600">tek ekranda.</span>
          </h1>
          <p className="mt-5 max-w-xl text-lg text-pretty text-zinc-600 sm:text-xl dark:text-zinc-400">
            Yoklama, ödev, turnuva ve aidat takibini kolaylaştırın; öğrencileriniz bulmaca, öğrenme yolu ve canlı oyunla her gün çalışsın.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#demo" className="rounded-xl bg-emerald-600 px-6 py-3.5 font-semibold text-white shadow-lg shadow-emerald-600/25 transition hover:bg-emerald-700">Ücretsiz demo isteyin</a>
            <a href="#ozellikler" className="rounded-xl border border-zinc-300 px-6 py-3.5 font-semibold transition hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-900">Özellikleri gör</a>
          </div>
          <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-zinc-600 dark:text-zinc-400">
            {["Kurulum gerektirmez", "Telefon ve tablette çalışır", "KVKK'ya uygun veli onayı"].map((t) => (
              <li key={t} className="flex items-center gap-1.5"><span className="text-emerald-600" aria-hidden>✓</span>{t}</li>
            ))}
          </ul>
        </div>
        <div className="mx-auto w-full max-w-md lg:max-w-none">
          <Suspense fallback={<div className="aspect-square animate-pulse rounded-2xl bg-zinc-100 dark:bg-zinc-900" />}>
            <HeroPuzzle />
          </Suspense>
        </div>
      </div>
    </section>
  );
}

async function HeroPuzzle() {
  await connection(); // günün bulmacası her gün değişir → derlemede değil, istek anında hesapla
  const dateKey = toDateKey(new Date(), DEFAULT_TZ);
  // "landing" diye bir kulüp yok → sadece ortak havuzdaki (clubId = null) bulmacalardan seçilir
  const p = await dailyPuzzle("landing", dateKey, zonedToUtc(dateKey, "00:00", DEFAULT_TZ));
  return <LandingPuzzle puzzle={p && { id: p.id, fen: p.fen, moves: p.moves, source: p.source, rating: p.rating }} />;
}

// ── Ortak bölüm kabuğu ──
function Band({ id, eyebrow, title, sub, muted, children }: { id?: string; eyebrow: string; title: string; sub?: string; muted?: boolean; children: ReactNode }) {
  return (
    <section id={id} className={`scroll-mt-16 px-4 py-20 sm:py-24 ${muted ? "bg-zinc-50 dark:bg-zinc-900/40" : ""}`}>
      <div className="mx-auto max-w-6xl">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold uppercase tracking-wider text-emerald-600">{eyebrow}</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-balance sm:text-4xl">{title}</h2>
          {sub && <p className="mt-4 text-lg text-pretty text-zinc-600 dark:text-zinc-400">{sub}</p>}
        </div>
        <div className="mt-12">{children}</div>
      </div>
    </section>
  );
}

const FEATURES: [string, string, string][] = [
  ["✅", "Tek tıkla yoklama", "Eğitmen ders ekranında Var / Yok / Geç / İzinli seçer; devam raporu kendiliğinden oluşur."],
  ["📚", "Ödev ve teslim", "Metin, PGN ya da dosya teslimi; puanlama ve geri bildirim. Kim teslim etmedi tek bakışta."],
  ["🗺️", "Öğrenme yolu", "Dünyalar, seviyeler ve yıldızlarla oyunlaştırılmış başlangıç eğitimi. Eğitmen kendi seviyelerini ekler."],
  ["🧩", "Bulmacalar", "Günün bulmacası, süreye karşı Bulmaca Yarışı, arkadaşla Düello ve temaya göre istatistik."],
  ["♟️", "Canlı oyun", "Kulüp içinde online oyun, sunucu saatli ve kulüp puanlı (ELO). Eğitmen oyunları canlı izler."],
  ["🏆", "Turnuva", "İsviçre ve herkes herkesle eşlendirme, Buchholz ve S-B; online ya da yüz yüze."],
  ["🔍", "Analiz", "Stockfish destekli analiz tahtası; oyunlardaki hatalar ve daha iyi hamleler otomatik bulunur."],
  ["💳", "Aidat ve veli paneli", "Dönem bazında aidat takibi, borçlu listesi; veliler devam ve ödevleri kendisi görür."],
];

function Features() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {FEATURES.map(([icon, title, text]) => (
        <div key={title} className="rounded-2xl border border-zinc-200 p-6 transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-zinc-900/5 dark:border-zinc-800">
          <span className="grid size-11 place-items-center rounded-xl bg-emerald-50 text-2xl dark:bg-emerald-950/60" aria-hidden>{icon}</span>
          <h3 className="mt-4 font-semibold">{title}</h3>
          <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">{text}</p>
        </div>
      ))}
    </div>
  );
}

// ── Ürün kartları: Kare64 ekranlarının sadeleştirilmiş örnekleri (örnek veri) ──
function Glimpses() {
  const card = "rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950";
  return (
    <div className="grid gap-5 lg:grid-cols-3">
      <div className={card}>
        <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">Yoklama · Cumartesi 10:00</p>
        <p className="mt-1 font-semibold">Başlangıç Sınıfı</p>
        <ul className="mt-4 flex flex-col gap-2.5 text-sm">
          {[["Öğrenci A", 0], ["Öğrenci B", 0], ["Öğrenci C", 2], ["Öğrenci D", 1]].map(([n, s]) => (
            <li key={n as string} className="flex items-center justify-between gap-2">
              <span>{n}</span>
              <span className="flex gap-1">
                {["Var", "Yok", "Geç"].map((l, i) => (
                  <span key={l} className={`rounded-md px-2 py-0.5 text-xs font-medium ${i === s ? ["bg-emerald-600 text-white", "bg-red-600 text-white", "bg-amber-500 text-white"][i] : "border border-zinc-200 text-zinc-500 dark:border-zinc-700"}`}>{l}</span>
                ))}
              </span>
            </li>
          ))}
        </ul>
      </div>
      <div className={card}>
        <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">Bulmaca Yarışı · 3 dakika</p>
        <div className="mt-4 flex items-end justify-between">
          <div><p className="text-sm text-zinc-500">Skor</p><p className="text-5xl font-bold tabular-nums">17</p></div>
          <div className="rounded-xl bg-zinc-900 px-4 py-2 font-mono text-2xl tabular-nums text-white dark:bg-zinc-100 dark:text-zinc-900">1:42</div>
        </div>
        <p className="mt-3 text-lg tracking-widest"><span className="text-red-600">✗</span><span className="text-zinc-300 dark:text-zinc-700">✗✗</span></p>
        <p className="mt-2 text-sm text-zinc-500">Bulmacalar giderek zorlaşır · kulüp sıralaması</p>
      </div>
      <div className={card}>
        <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">Turnuva · İsviçre · 3/5. tur</p>
        <table className="mt-4 w-full text-sm">
          <thead className="text-xs text-zinc-500"><tr><th className="pb-1.5 text-left font-medium">#</th><th className="pb-1.5 text-left font-medium">Oyuncu</th><th className="pb-1.5 text-right font-medium">Puan</th><th className="pb-1.5 text-right font-medium">BH</th></tr></thead>
          <tbody>
            {[["Öğrenci C", "3", "5½"], ["Öğrenci A", "2½", "6"], ["Öğrenci D", "2", "4½"], ["Öğrenci B", "1½", "5"]].map(([n, p, b], i) => (
              <tr key={n} className="border-t border-zinc-100 dark:border-zinc-800"><td className="py-1.5 text-zinc-400">{i + 1}</td><td>{n}</td><td className="text-right font-semibold tabular-nums">{p}</td><td className="text-right tabular-nums text-zinc-500">{b}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Steps() {
  const steps = [
    ["Kulübünüzü açıyoruz", "Demo talebinizden sonra kulübünüzü sistemde oluşturur, yönetici hesabınızı veririz."],
    ["Öğrencileri yüklüyorsunuz", "Excel listesini yapıştırın; kullanıcı adları ve geçici şifreler otomatik oluşur, yazdırıp dağıtırsınız."],
    ["Derslere başlıyorsunuz", "Sınıflarınızı ve ders programınızı kurun; yoklama, ödev ve bulmacalar hemen kullanılabilir."],
  ];
  return (
    <ol className="grid gap-6 md:grid-cols-3">
      {steps.map(([t, d], i) => (
        <li key={t} className="relative rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-950">
          <span className="grid size-10 place-items-center rounded-full bg-emerald-600 text-lg font-bold text-white">{i + 1}</span>
          <h3 className="mt-4 font-semibold">{t}</h3>
          <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">{d}</p>
        </li>
      ))}
    </ol>
  );
}

function Trust() {
  const items = [
    ["🔒", "Kulüpler birbirinden ayrı", "Her kulübün verisi yalnızca o kulübe görünür; sistem her sorguda bunu denetler."],
    ["👨‍👩‍👧", "Veli onayı", "Reşit olmayan öğrenciler için veliden KVKK açık rızası alınır; onay durumu yöneticiye görünür."],
    ["🧹", "Silme hakkı", "Silme talebinde kişisel veriler geri dönüşsüz olarak anonimleştirilir."],
    ["💾", "Yedekleme", "Veritabanı ve yüklenen dosyalar için otomatik yedekleme altyapısı hazır."],
  ];
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {items.map(([i, t, d]) => (
        <div key={t} className="rounded-2xl bg-zinc-50 p-6 dark:bg-zinc-900/60">
          <p className="text-2xl" aria-hidden>{i}</p>
          <h3 className="mt-3 font-semibold">{t}</h3>
          <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">{d}</p>
        </div>
      ))}
    </div>
  );
}

function Faq() {
  const qs = [
    ["Bilgisayara program kurmak gerekiyor mu?", "Hayır. Kare64 tarayıcıda çalışır; telefon, tablet ve bilgisayardan aynı hesapla girilir."],
    ["Öğrenciler hesaplarını kendileri mi açıyor?", "Hayır, hesapları kulüp yöneticisi açar (tek tek ya da Excel'den toplu). Öğrenci ilk girişte kendi şifresini belirler."],
    ["Veliler de sisteme girebiliyor mu?", "Evet. Velinin hesabı çocuğuna bağlanır; devam durumu, ödevler, turnuva sonuçları ve (açıksa) aidat durumunu görür."],
    ["Birden fazla şubemiz/kulübümüz var, olur mu?", "Olur. Bir kullanıcı birden çok kulübe üye olabilir ve kulüpler arasında geçiş yapabilir; veriler birbirine karışmaz."],
    ["Turnuvalar yüz yüze de yapılabiliyor mu?", "Evet. İsviçre ya da herkes herkesle eşlendirme yapılır, sonuçlar elle girilir, puan tablosu ve kulüp puanı otomatik hesaplanır."],
    ["Ücret ne kadar?", "Kulübün öğrenci sayısına göre teklif veriyoruz. Demo talebi bırakın, size uygun paketi birlikte belirleyelim."],
  ];
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-3">
      {qs.map(([q, a]) => (
        <details key={q} className="group rounded-xl border border-zinc-200 bg-white px-5 py-4 dark:border-zinc-800 dark:bg-zinc-950">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium [&::-webkit-details-marker]:hidden">
            {q}<span className="text-xl text-zinc-400 transition group-open:rotate-45" aria-hidden>+</span>
          </summary>
          <p className="mt-3 text-zinc-600 dark:text-zinc-400">{a}</p>
        </details>
      ))}
    </div>
  );
}

function Footer() {
  return (
    <footer className="border-t border-zinc-200 px-4 py-10 dark:border-zinc-800">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
        <div>
          <Logo />
          <p className="mt-2 text-sm text-zinc-500">Satranç kulüpleri için yönetim ve eğitim platformu.</p>
        </div>
        <nav className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-zinc-600 dark:text-zinc-400">
          <a href="#ozellikler" className="hover:underline">Özellikler</a>
          <a href="#sss" className="hover:underline">SSS</a>
          <a href="#demo" className="hover:underline">Demo isteyin</a>
          <Link href="/kvkk" className="hover:underline">KVKK Aydınlatma Metni</Link>
          <Link href="/giris" className="hover:underline">Giriş yap</Link>
          <ThemeToggle className="hover:underline" />
        </nav>
      </div>
      <p className="mx-auto mt-8 max-w-6xl text-xs text-zinc-400">© {2026} Kare64</p>
    </footer>
  );
}

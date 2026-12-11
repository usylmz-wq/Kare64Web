# Satranç Kulübü Yönetim Sistemi

Satranç kulüpleri için web tabanlı yönetim sistemi. İlk müşteri bir kulüp, ama sistem
**çok kulüplü (multi-tenant)** tasarlandı: ileride başka kulüplere de hesap açılacak.
Geliştirici: Ümit (tek kişi, lise öğrencisi). Adım adım plan: `ROADMAP.md`.

## Teknoloji

- **Next.js (App Router) + TypeScript + Tailwind CSS**
- **Prisma 6** (Prisma 7'ye yükseltme yapma; şema ve config yapısı farklı)
- **Microsoft SQL Server** (Ümit SQL Server'a hâkim, bilerek seçildi; PostgreSQL önerme)
- **Kimlik doğrulama:** kendi yazdığımız basit sistem → `bcryptjs` ile şifre hash'i,
  `jose` ile imzalı JWT, httpOnly cookie. (Aynı cookie Socket.io bağlantısında da doğrulanır.)
- **Canlı oyun:** Socket.io, Next.js ile aynı Node sürecinde (custom server: `server.ts`)
- **Satranç:** `chess.js` (kurallar, FEN/PGN), `react-chessboard` (tahta)

## Roller

- **Süper admin** (`User.isSuperAdmin`): platform sahibi. Kulüp açar, kulüp yöneticisi atar.
- Kulüp içi roller `ClubMember.role` alanında: `ADMIN`, `COACH`, `STUDENT`, `PARENT`.
- Bir kullanıcı birden fazla kulüpte olabilir. Girişten sonra aktif kulüp seçilir,
  aktif `clubId` oturumda (JWT) tutulur.

## KESİN KURALLAR

1. **Kulüp verisine her erişim `dbForClub(clubId)` ile yapılır** (`lib/tenant-db.ts`).
   Kulüp verisi için düz `prisma` kullanma. Bir kulüp başka kulübün verisini asla görmemeli.
   - İstisna: `Puzzle` → ortak havuz için `where: { OR: [{ clubId }, { clubId: null }] }`.
   - clubId'si olmayan ara tablolara (GroupMember, Attendance, Round, Pairing...)
     her zaman üst kaydın bu kulübe ait olduğunu kontrol ederek eriş.
2. **SQL Server'da enum yok.** Rol/durum alanları string. Değerler `lib/constants.ts` içinde;
   kodda her zaman o sabitleri kullan (`Role.STUDENT`), elle string yazma.
3. **Kullanıcı ve kulüp silinmez**, `isActive = false` yapılır. (İlişkiler NoAction.)
4. `User.email` ve `Puzzle.externalId` için `findUnique` kullanılamaz → `findFirst`.
5. `Club.settings` JSON metnidir → `parseClubSettings()` ile oku, `JSON.stringify` ile yaz.
6. **Yetki kontrolü her zaman sunucuda** (server action / route handler içinde rol kontrolü).
   Sadece butonu gizlemek yetki kontrolü değildir.
7. **Canlı oyunda sunucu otoritedir:** hamleyi sunucu `chess.js` ile doğrular, saati sunucu
   hesaplar (`lastMoveAt`). Her hamle veritabanına yazılır (sunucu yeniden başlarsa oyun devam eder).
8. Şema değişikliği → `npx prisma migrate dev --name <açıklama>`. Migration'ları elle silme.
9. Kullanıcı arayüzü **Türkçe**. Kod (değişken, fonksiyon, dosya adları) **İngilizce**.
10. Öğrencilerin çoğu çocuk: kişisel veriyi gereğinden fazla gösterme/toplama (KVKK).

## Çalışma şekli

- Ümit öğreniyor: her adımdan sonra **ne yaptığını ve neden** kısaca açıkla.
- Küçük adımlarla ilerle; bir seferde `ROADMAP.md`'deki tek bir adımı yap.
- Bir adım bitince çalıştırıp dene (`npm run dev`, `npx tsc --noEmit`), sonra
  ROADMAP'te o adımın kutusunu `[x]` yap.
- Paket kurmadan veya şemayı değiştirmeden önce ne yapacağını söyle.
- Emin olmadığın bir tasarım kararında sor, kendi kafana göre büyük değişiklik yapma.

## Komutlar

- `npm run dev` → geliştirme sunucusu (custom server: `server.ts` = Next.js + Socket.io, port 3000)
  - `server.ts` / `lib/live/*` değişince sunucuyu yeniden başlat (sayfalar gibi otomatik yenilenmez)
- `npm run build` + `npm start` → canlı mod (bkz. `DEPLOY.md`)
- `npx prisma studio` → veritabanını tarayıcıda görüntüle
- `npx prisma migrate dev --name <ad>` → şema değişikliğini uygula (Windows'ta önce dev sunucusunu durdur:
  çalışan sunucu Prisma dosyasını kilitler)
- `npx prisma db seed` → örnek veri (süper admin + 2 demo kulüp, tüm şifreler `demo1234`)
- `npm run puzzles:import -- --file <csv>` → Lichess bulmacalarını ortak havuza aktar
- `npm run puzzles:generate -- --mate1 300 --mate2 80` → deneme için mat bulmacaları üret (yavaş, arka planda çalıştır)
- `npm run learn:seed` → öğrenme yolu temel içeriği (5 dünya); var olan dünyalar atlanır
- `npm run courses:content` → örnek müfredatların boş konularına bölümler (`--dry` doğrula, `--replace "Müfredat/Konu"` yeniden yaz)
- Stockfish (tarayıcı, GPL-3.0): `predev`/`prebuild` ile `public/stockfish/`'e kopyalanır (git'e girmez)
- Pozisyon doğrularken: chess.js "sırası olmayan şah tehdit altında" durumunu kabul eder ama Stockfish
  reddeder → `illegalCheck()` (lib/learn/types.ts) / `validatePuzzle()` bunu kontrol eder
- `powershell -File scripts\backup.ps1` → veritabanı + yüklenen dosyaların yedeği

## Yerel ortam notları
- Veritabanı: SQL Server 2022 Express, `localhost:14330` (instance `SQLEXPRESS`). Bilgisayardaki
  SQL Server 2008 (`localhost:1433`) Prisma ile **çalışmaz**, kullanma.
- Yüklenen dosyalar `storage/` altında (public/ dışında, `/dosya/...` route'u yetki kontrolüyle verir).
- Next.js 16: `middleware.ts` yerine `proxy.ts`; Cache Components açık → cookie okuyan bileşen `<Suspense>` içinde.
- **Misafir oyuncu** (Faz 15): `User.isGuest` — giriş yapamaz, ClubMember'ı yok, sadece yüz yüze turnuvada.
  Üye listeleri ClubMember'dan geldiği için misafirler orada görünmez. Herkese açık sayfalar: `/tanitim`, `/t/<id>`.
- Sayfa dosyaları (`page.tsx`) sadece default export + `metadata` dışa aktarabilir; ortak parçaları ayrı dosyaya koy.

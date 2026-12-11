# Yol Haritası

Her adımda Claude'a şunu yazman yeterli: **"ROADMAP'teki X.Y adımını yap"**
Biten adımı test et, git commit at, sonra sonrakine geç.

> 💡 Faz 4 bitince sistemi kulübe göster ve kullanmaya başlat. Geri bildirim almak,
> her şeyi bitirip sonra göstermekten çok daha değerli.

---

## Faz 0 — Kurulum

- [x] **0.1 Prisma + SQL Server bağlantısı**
  `prisma@6` ve `@prisma/client@6` kur. `prisma/schema.prisma` hazır, dokunma.
  `.env` içine `DATABASE_URL` (SQL Server) ekle, `.gitignore`'da `.env` olduğunu kontrol et.
  `npx prisma validate` çalıştır, hata varsa düzelt.
  ✅ Bitti: validate hatasız.

- [x] **0.2 İlk migration + filtreli indeksler**
  `npx prisma migrate dev --name init`. Ardından `prisma/filtered-indexes.sql`
  içindeki talimatla ikinci migration'ı oluştur.
  ✅ Bitti: SSMS'te tablolar ve iki filtreli indeks görünüyor.

- [x] **0.3 Prisma client + seed**
  `prisma/seed.ts`: 1 süper admin, 1 demo kulüp, kulüpte 1 admin, 1 eğitmen,
  3 öğrenci, 1 veli (bir öğrenciye bağlı), 1 grup. Şifreler bcrypt ile hash'li.
  ✅ Bitti: `npx prisma db seed` çalışıyor, Prisma Studio'da veriler var.

- [x] **0.4 Git**
  `git init`, ilk commit. (GitHub'a yüklenecekse `.env`'in gitmediğinden emin ol.)

## Faz 1 — Giriş ve yetki

- [x] **1.1 Giriş / çıkış**
  `bcryptjs` + `jose`. Kullanıcı adı + şifre ile giriş sayfası (Türkçe), JWT httpOnly cookie,
  çıkış. Oturum yardımcıları: `lib/auth.ts` → `getSession()`, `requireSession()`.
  ✅ Bitti: seed kullanıcısıyla giriş/çıkış çalışıyor.

- [x] **1.2 Sayfa koruması**
  `middleware.ts`: giriş yapmamış kullanıcı `/giris`'e yönlensin.
  ✅ Bitti: çıkış yapınca korumalı sayfalar açılmıyor.

- [x] **1.3 Kulüp seçimi**
  Giriş sonrası: tek kulübü varsa direkt o kulübe, birden fazlaysa seçim ekranı.
  Aktif `clubId` + rol JWT'ye yazılır. Üst menüden kulüp değiştirilebilir.
  ✅ Bitti: iki kulüplü bir test kullanıcısıyla geçiş çalışıyor.

- [x] **1.4 Rol kontrol yardımcıları**
  `requireRole([Role.ADMIN, Role.COACH])`, `requireSuperAdmin()`, `getClubDb()`
  (oturumdaki clubId ile `dbForClub` döner).
  ✅ Bitti: öğrenci, admin sayfasına URL ile girmeye çalışınca engelleniyor.

- [x] **1.5 Ana yerleşim (layout)**
  Role göre değişen yan menü, üstte kulüp adı/logosu ve kullanıcı menüsü.
  Her rol için boş bir panel (dashboard) sayfası. Mobilde de düzgün görünmeli.

## Faz 2 — Süper admin paneli

- [x] **2.1 Kulüp listesi + kulüp oluşturma** (ad, slug, şehir, plan)
- [x] **2.2 Kulübe yönetici atama** (yeni kullanıcı oluştur veya mevcut kullanıcıyı ata)
- [x] **2.3 Kulübü pasif/aktif yapma** (pasif kulübün üyeleri giriş yapınca uyarı görür)

## Faz 3 — Kulüp yönetimi (kulüp admini)

- [x] **3.1 Üye listesi** (rol filtresi, arama) + **üye ekleme** (ad, kullanıcı adı, geçici şifre, rol)
- [x] **3.2 Toplu öğrenci ekleme** (Excel/CSV yükleme, önizleme, sonra kaydet)
- [x] **3.3 Veli–öğrenci bağlama**
- [x] **3.4 Şifre sıfırlama** (admin geçici şifre verir, kullanıcı ilk girişte değiştirir)
- [x] **3.5 Kulüp ayarları** (ad, logo, renk, aidat tutarı, özellik aç/kapa → `Club.settings`)

## Faz 4 — Gruplar ve yoklama

- [x] **4.1 Grup CRUD** + gruba eğitmen atama
- [x] **4.2 Gruba öğrenci ekleme/çıkarma**, öğrenciyi başka gruba taşıma
- [x] **4.3 Ders programı** (tekrarlayan haftalık ders oluşturma, takvim görünümü)
- [x] **4.4 Yoklama alma** (eğitmen ders ekranında tek tıkla Var/Yok/Geç/İzinli)
- [x] **4.5 Yoklama raporu** (öğrenci bazında devam oranı)

🚀 **Kulübe ilk sürümü göster.**

## Faz 5 — Duyurular ve materyaller

- [x] **5.1 Duyurular** (kulüp geneli veya gruba, sabitleme) + panelde son duyurular
- [x] **5.2 Materyal kütüphanesi** (link, PGN, dosya; gruba göre)

## Faz 6 — Ödevler ve görevler

- [x] **6.1 Ödev oluşturma** (eğitmen: başlık, açıklama, son tarih, grup, puanlı/puansız)
- [x] **6.2 Öğrenci ödev listesi + teslim** (metin, PGN, dosya)
- [x] **6.3 Puanlama + geri bildirim**, teslim durumu tablosu (kim teslim etti/etmedi)

## Faz 7 — Bulmacalar

- [x] **7.1 Tahta bileşeni** (`react-chessboard` + `chess.js`, sürükle-bırak, tahta çevirme).
  Bu bileşen canlı oyunda da kullanılacak, ona göre genel yaz.
- [x] **7.2 Bulmaca çözme ekranı** (rakip hamlesi otomatik, doğru/yanlış kontrolü, ipucu)
- [x] **7.3 Lichess bulmaca içe aktarma betiği** (CSV'den seçilen bir kısmı, `clubId = null`,
  temalar `PuzzleTheme` tablosuna)
- [x] **7.4 Eğitmenin kendi bulmacasını oluşturması** (pozisyon kur → çözümü oyna → kaydet)
- [x] **7.5 Bulmaca setini ödev olarak verme** (`AssignmentPuzzle`)
- [x] **7.6 Bulmaca istatistikleri** (çözülen sayısı, başarı oranı, temaya göre)

## Faz 8 — Canlı oyun

- [x] **8.1 Custom server**: `server.ts` → Next.js + Socket.io aynı süreçte. `npm run dev` güncellenir.
- [x] **8.2 Socket kimlik doğrulama** (cookie'deki JWT doğrulanır, socket kulüp odasına katılır)
- [x] **8.3 Lobi ve meydan okuma** (çevrimiçi kulüp üyeleri, süre seçimi, kabul/ret)
- [x] **8.4 Oyun odası**: hamle gönder → sunucu doğrular → iki tarafa yayınla → DB'ye yaz
- [x] **8.5 Saat**: sunucu tarafında hesap, süre bitince oyunu bitir
- [x] **8.6 Oyun sonu**: mat, pat, terk, beraberlik teklifi, üçlü tekrar, 50 hamle, yetersiz materyal
- [x] **8.7 Bağlantı kopması**: yeniden bağlanınca oyuna dön; 60 sn dönmezse kaybeder
- [x] **8.8 ELO güncelleme** + `RatingHistory`
- [x] **8.9 Oyun geçmişi ve PGN görüntüleyici** (hamle hamle ileri/geri)
- [x] **8.10 Eğitmen için canlı izleme** (devam eden oyunları seyretme)

## Faz 9 — Turnuvalar

- [x] **9.1 Turnuva oluşturma + kayıt** (format, tur sayısı, süre, online/yüz yüze)
- [x] **9.2 Herkes herkesle (round robin) eşlendirme**
- [x] **9.3 Basit İsviçre eşlendirme** (puan grupları, tekrar eşleşme yok, renk dengesi, bay)
- [x] **9.4 Turu başlat** → online turnuvada oyunlar otomatik açılır
- [x] **9.5 Yüz yüze turnuva için elle sonuç girişi**
- [x] **9.6 Puan tablosu** (Buchholz, Sonneborn-Berger) + turnuva sonu ELO

## Faz 10 — Ekstralar

- [x] **10.1 Veli paneli** (çocuğun yoklaması, ödevleri, turnuva sonuçları)
- [x] **10.2 Aidat takibi** (dönem bazında ödendi/ödenmedi, borçlu listesi)
- [x] **10.3 Öğrenci ilerleme sayfası** (puan grafiği, bulmaca, devam)
- [x] **10.4 Rozetler ve liderlik tablosu**
- [x] **10.5 Bildirimler** (yeni ödev, turnuva başlıyor)

## Faz 11 — Yayına alma

- [x] **11.1 Production build** (`npm run build`, ortam değişkenleri)
- [ ] **11.2 Sunucu**: VPS + Docker (uygulama + SQL Server Express) ya da Azure SQL _(dosyalar hazır: Dockerfile, docker-compose.yml — sunucuda denenmedi)_
- [ ] **11.3 Alan adı + HTTPS** (WebSocket desteği olan reverse proxy, ör. Caddy/Nginx) _(Caddyfile hazır — alan adı alınınca)_
- [x] **11.4 Otomatik veritabanı yedeği**
- [x] **11.5 KVKK**: aydınlatma metni, veli onayı akışı, veri silme (anonimleştirme)
- [x] **11.6 Yerel ağda deneme**: `scripts/start-lan.ps1` (canlı mod, `ALLOW_HTTP=1`), bkz. DEPLOY.md "Seçenek 0"

## Faz 12 — Bulmaca oyunları
_(Ürün kararı 2026-11-28: kulüp sistemi kalır; satranc365 tarzı öğrenme özellikleri kulüp üyelerine eklenir.)_

- [x] **12.1 Günün bulmacası** (kulüp başına her gün aynı bulmaca, panelde kart, günlük çözenler listesi)
- [x] **12.2 Bulmaca Yarışı** (süreye karşı: 3 veya 5 dk, zorluk giderek artar, 3 hatada biter, kişisel rekor + kulüp sıralaması)
- [x] **12.3 Bulmaca Düellosu** (iki üye aynı bulmaca dizisini aynı anda çözer, Socket.io, canlı skor)

## Faz 13 — Öğrenme yolu (oyunlaştırılmış başlangıç eğitimi)

- [x] **13.1 Altyapı**: dünya → bölüm (Isınma/Gelişme/Ustalık/Şampiyon) → seviye; ilerleme ve yıldız (şema değişikliği)
- [x] **13.2 Mini oyun motorları**: "kareyi bul", "taşın gidebileceği kareler", "en az hamlede hedefe" (yıldız), "tehdidi gör", süreli tur
- [x] **13.3 İlk dünyalar** (tahta, taşların hareketi, saldır-al, mat) — içerik kulübe ait, eğitmen ekleyebilir
- [x] **13.4 Eğitmen paneli**: öğrencilerin öğrenme yolu ilerlemesi, dünyayı ödev olarak verme

## Faz 14 — Analiz araçları

- [x] **14.1 Analiz tahtası** (Stockfish tarayıcıda/WebAssembly, değerlendirme çubuğu, en iyi hamle, varyant)
- [x] **14.2 Tahta düzenleyici** (pozisyon kur → FEN; bulmaca editörü de bunu kullanır)
- [x] **14.3 Oyun analizi** (oyun geçmişinden "analiz et": hatalar/kaçırılan taktikler)

## Faz 15 — Kulüp dışına açık turnuvalar
_(Kulüpler arası online turnuva: platformda birden fazla kulüp olunca ayrı faz.)_

- [x] **15.1 Misafir oyuncu**: hesabı olmayan oyuncuyu (ad, doğum yılı, kulüp, UKD) yüz yüze turnuvaya ekleme; giriş yapamaz, kulüp puanı yok
- [x] **15.2 Açık turnuva kaydı**: herkese açık bağlantı + kayıt formu (veli onayı, KVKK), düzenleyen onaylar/reddeder
- [x] **15.3 Herkese açık sonuç sayfası**: eşlendirme, sonuçlar, puan tablosu girişsiz; ad gösterimi (kısaltılmış/tam) turnuvaya göre

## Faz 16 — Antrenör deneyimi (kampüs tarzı)
_(Ürün kararı 2026-12-09: "Grup" → "Sınıf" (arayüz + `/siniflar`; kodda `Group` kalır). Menü yanda kalır —
fikir ilhamı alınan sistemden farklı olsun. Özellik fikirleri alınır; ad, logo, maskot, içerik kopyalanmaz.)_

- [x] **16.1 Antrenör ana sayfası**: renkli hızlı işlem kartları, 4 sayaç (sınıf, öğrenci, bu hafta ders, not bekleyen),
  haftalık ders grafiği, sınıflara göre öğrenci, bugünkü dersler (yoklama durumu), yaklaşan ödevler
- [x] **16.2 Yönetici ana sayfası** aynı düzende (tüm kulüp: sınıflar, eğitmenler, aidat özeti)
- [x] **16.3 Motivasyon**: eğitmen öğrenciye yıldız verir (sebep ile), aylık yıldız sıralaması, "ayın öğrencisi" (şema değişikliği)
- [x] **16.4 Sunum modu**: bulmacayı/pozisyonu büyük ekranda sınıfa göster, çözümü adım adım aç (akıllı tahta için)
- [x] **16.5 Müfredat + Ders Anlat**: konu → ders → adımlar (pozisyon + açıklama); eğitmen derste sunum modunda anlatır,
  ders programındaki derse bağlanır (şema değişikliği)
- [x] **16.6 Açılışlar**: açılış kütüphanesi (kulübe ait), hamle ağacı, öğrenciye açılış antrenmanı

## Faz 17 — Eksikler ve görünüm (örnek sistemle karşılaştırma)
_(Karar 2026-12-09: önce görünüm, sonra özellikler. Ana renk = kulübün rengi (`Club.primaryColor`).
Mesajlaşma şimdilik yok. Dil seçimi ve maskot yapılmayacak.)_

- [x] **17.1 Görsel yenileme**: açık gri zemin + gölgeli beyaz kartlar, kulüp rengiyle vurgu (düğme, seçili menü), renkli ikonlar, avatar
- [x] **17.2 Menü gruplama**: yan menü başlıklar altında (Öğretim, Açılış & Kütüphane, Ödev, Analiz, Canlı, Kulüp)
- [x] **17.3 Ders İlerlemesi**: sınıf × müfredat dersi — hangisi işlendi (ders programı bağlantısından)
- [x] **17.4 Ödev Takip tablosu**: öğrenciler × ödevler (yaptı / yapmadı / not)
- [x] **17.5 Açılış seviyeleri**: Temel / İleri / Usta Hazırlık (şema değişikliği)
- [x] **17.6 Simultane**: eğitmen tüm sınıfa karşı aynı anda (her öğrenciye tahta, saatsiz + puansız, oyunlar kaydedilir; /simultane)
- [x] **17.7 Hafıza Oyunu**: pozisyonu birkaç saniye göster, öğrenci taşları yerine koysun

## Faz 18 — Ekran görüntülerinden kalanlar

- [x] **18.1 Müfredat dersi ödev**: müfredat dersi sınıfa ödev olarak verilir; öğrenci bölüm bölüm ilerler (x/n bölüm, kaldığın yerden devam), soru bölümleri sunucuda doğrulanır
- [x] **18.2 Derste mini oyun bölümleri**: Kareyi bul · Gidebileceği kareler · Hedef avı (taş topla); tahtaya tıklayarak kurulur, sunucuda doğrulanır
- [x] **18.3 Süreli simultane** (öğrenci süresi + ek süre, eğitmen 3 katı)
- [x] **18.4 Küçük cilalar**: eğitmen panelinde Ödev Takibi / Simultane kartları, tema düğmesi, derste "Hedef" satırı

## Faz 19 — Anlatımlı açılış dersleri

- [x] **19.1 Açılış bölümleri**: her açılışa numaralı bölümler (varyant / model parti / eğitim oyunu); açıklamalı PGN yapıştırarak eklenir ({yorum} → hamle açıklaması)
- [x] **19.2 Anlatımlı oynatıcı**: solda açılış/bölüm listesi, ▶ otomatik oynatma (hız, çevir, x/n), her hamlenin açıklaması tarayıcı sesiyle okunur
- [x] **19.3 Yıldızlı hamleler**: eğitmen önemli hamleleri ★ işaretler, öğrenci "Sına" modunda bulur (★ x/n), ilerleme kaydedilir
- [x] **19.4 Eğitmen ses kaydı**: bölüme mikrofonla kayıt (varsa tarayıcı sesi yerine çalar)

## Faz 20 — Eğitim kütüphanesi ve kalan eksikler

- [x] **20.1 Eğitim Kütüphanesi**: solda müfredatlar ve dersleri, sağda ders (hedef, bölümler, ilerleme); eğitmene salt okunur göz atma; demoya Anaokulu / Adım 1-2 / Turnuva 1-4 iskeleti
- [x] **20.2 Derste sesli anlatım**: anlatım bölümleri tarayıcı sesiyle okunur, eğitmen isterse kendi sesini kaydeder
- [x] **20.3 Güvenli Kare oyunu**: taşı rakibin saldırmadığı kareye koy (yeni mini oyun bölümü, sunucuda doğrulanır)
- [x] **20.4 Panel küçükleri**: eğitmen panelinde "Analiz edilen oyunlar" sayacı ve "Öğrenci oyunları" bağlantısı

## Faz 21 — Karne, sertifika, sınav

- [x] **21.1 Gelişim karnesi**: öğrencinin dönem özeti (devam, ödev, bulmaca, kulüp puanı grafiği, eğitmen görüşü); yazdırılabilir, veli de görür
- [x] **21.2 Sertifika**: müfredatı bitirene / turnuvada derece alana kulüp adı ve rengiyle yazdırılabilir sertifika
- [x] **21.3 Sınav**: bulmacalardan süreli test (soru sayısı, süre), sınıfa açılır, sunucu puanlar, sonuç tablosu

## Faz 22 — Görünüm
_(Karar 2026-12-11: dil seçimi yine yok; temalar tarayıcıda saklanır, hesaba yazılmaz.)_

- [x] **22.1 Temalar**: Gündüz / Keskin (açık, yüksek kontrast) / Arduvaz (koyu, mavi-gri) / Gece (koyu, yüksek kontrast); üst çubukta tema menüsü
- [x] **22.2 Açılış anlatımları**: bölümü olmayan 38 açılışa ikişer anlatımlı bölüm (`npm run openings:chapters`, `--dry` ile sadece doğrula)
- [x] **22.3 Uzman seviyesi (yapı ve planlar)**: 45 açılış (ikişer anlatımlı bölüm; `npm run openings:levels`, `--dry` ile doğrula)
- [x] **22.4 Turnuva seviyesi repertuvarları**: 48 açılış (20 beyaz, 28 siyah), her birinde ana hat + iki önemli sapma (aynı `openings:levels` betiği)
- [x] **22.5 Anlatımlı ders hissi**: hamleler arası rastgele "düşünme" beklemesi, taş sesi (Web Audio, dosyasız), son açıklama iki kez okunmuyor
- [x] **22.6 Özgün adlandırma**: seviyeler Temel / Turnuva / Uzman; açılış adları ve sekme açıklamaları kendi düzenimizle (ör. "Sicilya: Najdorf", "London Sistemi")

## Faz 23 — Sınıf ve ders yönetimi (eğitmen/yönetici iş akışı)
İlham: Ümit'in gösterdiği ekranlar (2026-12-11). Sadece iş akışı alınır; görünüm, metin ve adlar Kare64'ün.
- [x] **23.1 Sınıf ayarları + müfredat ataması**: kapasite, aktif/pasif; sınıfa birden çok müfredat (biri ana);
      yönetici için sınıf tablosu, toplu müfredat atama ekranı (şema değişikliği)
- [x] **23.2 Sınıf sayfası**: ders durumu (son işlenen, sıradaki konu, ilerleme) + "Dersi şimdi başlat" (bugün / her hafta)
- [x] **23.3 Ders oturumu**: konu seçicide işaretler (işlendi, son işlenen, ödev verildi), konuyu tek tıkla ödev ver,
      öğrenci başına değerlendirme notu, "Dersi tamamla", simultaneye kısayol
- [ ] **23.4 Ödev atama sihirbazı**: öğrenci seç (sınıf filtresi, arama, tümü) + birden çok müfredat dersi → kişiye özel ödev
- [ ] **23.5 Ders programı**: aylık ve liste görünümü, eğitmen/sınıf filtresi, sınıf öğrencilerini önizleme
- [ ] **23.6 Öğrenci yönetimi**: tabloda sınıf değiştirme/ek sınıf, son giriş, filtreler, CSV dışa aktarma
- [x] **23.7 Anlatım ekranı (sunum)**: üstte müfredat · konu başlığı + Anlatım/Sorular sekmeleri, sağda bölümler listesi
  (tıklayınca o bölüme gider), altta önceki/sonraki konu; ders oturumundan açılınca "Derse dön"
- [x] **23.8 Pozisyondan bota karşı oyna**: sunum ekranında tahtadaki konumdan, 10 kademeli zorluk (düşükte sığ + bazen
  rastgele hamle), renk seçimi, geri al, oyun sonu mesajı
- [x] **23.9 Canlı derse yansıt**: ders oturumundan açılan sunumda "📡 Canlı derse yansıt" (izleyen sayısıyla);
  sınıftaki öğrencilere zil bildirimi, /canli/<ders> sayfasında tahta + bölüm metni canlı (bot oyunu dahil)
- [x] **23.10 Örnek müfredat içerikleri**: 45 boş konuya bölümler (anlatım + soru + mini oyun), `npm run courses:content`;
  pozisyonlar uygulamanın kuralıyla, soru cevapları Stockfish ile (tek doğru hamle) doğrulandı
Alınmayanlar: sınıf davet kodu/linki (açık üyelik ertelendi), kampüs/şube, online/hibrit canlı ders (Meet), maskot, dil seçimi.

## Ertelenenler

- Herkese açık üyelik, Google ile giriş, e-postayla şifre sıfırlama, bireysel premium abonelik
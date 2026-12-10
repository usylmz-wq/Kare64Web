# Yayına alma (Faz 11)

## Ortam değişkenleri
`.env.example` dosyasına bak. Gerekenler: `DATABASE_URL`, `SESSION_SECRET` (uzun rastgele anahtar).
Canlıda `SESSION_SECRET` geliştirmedekinden **farklı** olmalı.

## Seçenek 0 — Yerel ağda deneme (internet yok, HTTPS yok)
Kulüpte aynı Wi-Fi'deki cihazlarla (akıllı tahta, tabletler) gerçek kullanım denemesi için.

1. Bir kez, **yönetici** PowerShell'de güvenlik duvarı izni:
   ```powershell
   New-NetFirewallRule -DisplayName "Kare64 (yerel ağ)" -Direction Inbound -Protocol TCP -LocalPort 3000 -Action Allow -Profile Private,Public -RemoteAddress LocalSubnet
   ```
   (`-RemoteAddress LocalSubnet`: sadece aynı ağdaki cihazlar bağlanabilir, internetten değil.)
2. Başlat: `powershell -ExecutionPolicy Bypass -File scripts\start-lan.ps1` → ekranda yazan
   `http://192.168.x.x:3000` adresini cihazlarda aç.
3. `ALLOW_HTTP=1` sayesinde HTTPS olmadan giriş yapılabilir. Bu yüzden **sadece güvendiğin kulüp ağında** kullan;
   açık/misafir Wi-Fi'de aynı ağdaki biri oturum anahtarını okuyabilir.
4. Bilgisayar kapanınca / uykuya geçince site de kapanır (Güç ayarlarından uykuyu kapat).

## Seçenek A — VPS + Docker (önerilen)
Gerekenler: Linux VPS (2 GB+ RAM; SQL Server en az 2 GB ister), Docker, alan adı.

1. Alan adının DNS'inde bir **A kaydı** oluştur → VPS'in IP adresi.
2. Projeyi sunucuya kopyala (git ile).
3. `.env.docker.example` → `.env.docker` olarak kopyala ve doldur (`DOMAIN`, `DB_PASSWORD`, `SESSION_SECRET`).
4. Başlat:
   ```
   docker compose --env-file .env.docker up -d --build
   ```
   - `db`: SQL Server 2022 Express
   - `db-init`: veritabanı yoksa oluşturur
   - `app`: açılışta `prisma migrate deploy` çalıştırır, sonra uygulamayı başlatır
   - `caddy`: HTTPS sertifikasını otomatik alır; WebSocket (canlı oyun) bağlantılarını iletir
   - `backup`: her gece 03:00'te yedek alır (aşağıya bak)
5. İlk süper admini oluştur: `docker compose exec app npx prisma db seed`
   **Sonra hemen** `superadmin` ile girip şifresini değiştir; demo kullanıcıları pasif yap
   (veya seed yerine sadece süper admin oluşturan bir betik kullan).
6. Güncelleme: `git pull && docker compose --env-file .env.docker up -d --build`

> Bu Docker dosyaları geliştirme bilgisayarında **denenmedi** (Docker kurulu değildi).
> İlk kurulumda logları izle: `docker compose logs -f app`

## Seçenek B — Windows sunucu / kulüp bilgisayarı
1. SQL Server 2022 Express (TCP açık, bkz. CLAUDE.md), Node.js LTS kur.
2. `npm ci && npx prisma generate && npx prisma migrate deploy && npm run build`
3. `npm start` (3000 portu). HTTPS için önüne Caddy koy: `caddy reverse-proxy --from alanadi.com --to localhost:3000`
4. Uygulamanın sürekli çalışması için Görev Zamanlayıcı ile "oturum açılışında başlat" veya NSSM ile servis yap.

## Yedekler (11.4)
- **Docker:** `./backups/db/*.bak` (veritabanı) ve `./backups/files/*.tar.gz` (yüklenen dosyalar), 14 gün saklanır.
- **Windows:** `scripts/backup.ps1` → varsayılan `%USERPROFILE%\Kare64Yedek`. Her gece çalıştırmak için (yönetici gerekmez):
  ```powershell
  $a = New-ScheduledTaskAction -Execute "powershell.exe" -Argument "-NoProfile -ExecutionPolicy Bypass -File `"$PWD\scripts\backup.ps1`""
  Register-ScheduledTask -TaskName "Kare64 Yedek" -Action $a -Trigger (New-ScheduledTaskTrigger -Daily -At 3am)
  ```
- **Yedeği başka bir yere de kopyala** (harici disk / bulut). Aynı makinedeki yedek, makine bozulunca kaybolur.
- Geri yükleme denemesi: `RESTORE VERIFYONLY FROM DISK = N'...\Kare64Web-....bak'` — ayda bir gerçek geri yüklemeyi test ortamında dene.

## Yayın öncesi kontrol listesi
- [ ] `SESSION_SECRET` yeni ve gizli
- [ ] Demo kullanıcılar (`demo1234` şifreli) pasif veya silinmiş
- [ ] KVKK aydınlatma metni (`/kvkk`) kulüp bilgileriyle dolduruldu ve hukukçuya kontrol ettirildi
- [ ] HTTPS çalışıyor (cookie'ler canlıda sadece HTTPS'te gönderilir)
- [ ] İlk yedek alındı ve doğrulandı
- [ ] Bulmaca havuzu: `npm run puzzles:import -- --file lichess_db_puzzle.csv --limit 20000`

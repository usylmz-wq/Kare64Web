#!/bin/sh
# 11.4 Docker yedek servisi: her gece 03:00'te veritabanı + yüklenen dosyalar.
# Veritabanı yedeği db konteynerinin /var/opt/mssql/backup klasörüne (= ./backups/db) yazılır.
set -u
KEEP_DAYS="${KEEP_DAYS:-14}"
mkdir -p /backups/db /backups/files

while true; do
  # Bir sonraki 03:00'e kadar bekle
  now=$(date +%s)
  next=$(date -d "tomorrow 03:00" +%s 2>/dev/null || echo $((now + 86400)))
  [ "$(date +%H)" -lt 3 ] && next=$(date -d "today 03:00" +%s)
  sleep $((next - now))

  stamp=$(date +%Y%m%d-%H%M)
  /opt/mssql-tools/bin/sqlcmd -S db -U sa -P "$DB_PASSWORD" -b -Q \
    "BACKUP DATABASE [Kare64Web] TO DISK = N'/var/opt/mssql/backup/Kare64Web-$stamp.bak' WITH INIT, CHECKSUM" \
    && echo "$(date) veritabanı yedeği: Kare64Web-$stamp.bak" \
    || echo "$(date) HATA: veritabanı yedeği alınamadı"
  tar -czf "/backups/files/storage-$stamp.tar.gz" -C / storage && echo "$(date) dosya yedeği: storage-$stamp.tar.gz"

  # Eski yedekleri sil
  find /backups/db -name '*.bak' -mtime +"$KEEP_DAYS" -delete
  find /backups/files -name '*.tar.gz' -mtime +"$KEEP_DAYS" -delete
done

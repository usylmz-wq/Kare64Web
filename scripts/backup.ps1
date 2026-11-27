# scripts/backup.ps1 — 11.4 Windows'ta yedek (SQL Server Express'te SQL Agent olmadığı için betikle).
#   Elle:      powershell -ExecutionPolicy Bypass -File scripts\backup.ps1
#   Her gece:  DEPLOY.md → "Windows'ta otomatik yedek" (Görev Zamanlayıcı)
param(
  [string]$Server = "localhost,14330",
  [string]$Database = "Kare64Web",
  [string]$Dest = "$env:USERPROFILE\Kare64Yedek",
  [int]$KeepDays = 14,
  # Yedeği SQL Server servisi yazar → hedef klasöre bu hesaba yazma izni verilir
  [string]$ServiceAccount = 'NT Service\MSSQL$SQLEXPRESS'
)
$ErrorActionPreference = "Stop"
$project = Split-Path $PSScriptRoot -Parent
$stamp = Get-Date -Format "yyyyMMdd-HHmm"
New-Item -ItemType Directory -Force $Dest | Out-Null
icacls $Dest /grant "${ServiceAccount}:(OI)(CI)M" | Out-Null

# 1) Veritabanı
$bakFile = Join-Path $Dest "$Database-$stamp.bak"
sqlcmd -S $Server -E -b -Q "BACKUP DATABASE [$Database] TO DISK = N'$bakFile' WITH INIT, CHECKSUM" | Out-Null
if ($LASTEXITCODE -ne 0) { throw "Veritabanı yedeği alınamadı" }
Write-Output "Veritabanı yedeği: $bakFile"

# 2) Yüklenen dosyalar (materyal, ödev teslimleri)
$storage = Join-Path $project "storage"
if (Test-Path $storage) {
  Compress-Archive -Path "$storage\*" -DestinationPath "$Dest\storage-$stamp.zip" -Force
  Write-Output "Dosya yedeği: $Dest\storage-$stamp.zip"
}

# 3) Eski yedekleri sil
Get-ChildItem $Dest -File | Where-Object { $_.LastWriteTime -lt (Get-Date).AddDays(-$KeepDays) } | Remove-Item
Write-Output "Tamam. $KeepDays günden eski yedekler silindi."

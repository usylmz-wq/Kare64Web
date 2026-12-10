# Kare64 — yerel ağda deneme (kulüpteki tablet / akıllı tahta aynı Wi-Fi'den bağlanır)
# Kullanım:  powershell -ExecutionPolicy Bypass -File scripts\start-lan.ps1
# HTTPS olmadığı için ALLOW_HTTP=1 ile çalışır. İnternete açık sunucuda KULLANMA (bkz. DEPLOY.md).

Set-Location (Split-Path $PSScriptRoot -Parent)
$env:ALLOW_HTTP = "1"

Write-Host "Derleniyor (birkaç dakika sürebilir)..."
npm run build
if ($LASTEXITCODE -ne 0) { Write-Host "Derleme başarısız." -ForegroundColor Red; exit 1 }

$ips = Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.IPAddress -notlike "127.*" -and $_.IPAddress -notlike "169.254*" } | ForEach-Object IPAddress
Write-Host ""
Write-Host "Diğer cihazlardan şu adreslerden biriyle girin:" -ForegroundColor Green
$ips | ForEach-Object { Write-Host "   http://$($_):3000" -ForegroundColor Green }
Write-Host "Kapatmak için Ctrl+C"
Write-Host ""
npm start

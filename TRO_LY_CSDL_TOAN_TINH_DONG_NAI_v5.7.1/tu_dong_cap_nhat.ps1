$versionUrl = "https://raw.githubusercontent.com/hungcnfree/lbg-dongnai/main/version.json?t=" + [DateTimeOffset]::UtcNow.ToUnixTimeSeconds()
$tempZip = Join-Path $env:TEMP "csdl_dongnai_update.zip"
$tempExtract = Join-Path $env:TEMP "csdl_dongnai_extract"
$destDir = Join-Path $PSScriptRoot "chrome_extension"

Clear-Host
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "   TRO LY TU DONG CSDL - BAN TOAN TINH DONG NAI" -ForegroundColor Yellow
Write-Host "   Tac quyen: (c) 2026 Thay Nong Van Hung va Cong dong AI" -ForegroundColor Gray
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "[*] Dang kiem tra phien ban moi nhat tu GitHub..." -ForegroundColor White

try {
    $vData = Invoke-RestMethod -Uri $versionUrl -UseBasicParsing
    $latestVer = $vData.version
    $zipUrl = $vData.downloadUrls.dongNaiZip
    if (-not $zipUrl) {
        $zipUrl = "https://hungcnfree.github.io/lbg-dongnai/TRO_LY_CSDL_TOAN_TINH_DONG_NAI_v" + $latestVer + ".zip"
    }
    Write-Host "[*] Phat hien phien ban moi: v$latestVer" -ForegroundColor Green
    Write-Host "[*] Dang tai goi tien ich: $zipUrl" -ForegroundColor Cyan
    Invoke-WebRequest -Uri $zipUrl -OutFile $tempZip -UseBasicParsing
} catch {
    Write-Host "[!] Chua tai duoc goi cap nhat. Vui long kiem tra mang roi chay lai." -ForegroundColor Red
    Write-Host "Nhan Enter de dong cua so..." -ForegroundColor Gray
    Read-Host
    exit 1
}

if (Test-Path $tempExtract) { Remove-Item $tempExtract -Recurse -Force }
Write-Host "[*] Dang giai nen va cap nhat ma nguon tien ich..." -ForegroundColor White
Expand-Archive -Path $tempZip -DestinationPath $tempExtract -Force

$srcExt = Join-Path $tempExtract "chrome_extension"
if (-not (Test-Path $srcExt)) {
    $found = Get-ChildItem -Path $tempExtract -Filter "chrome_extension" -Recurse | Select-Object -First 1
    if ($found) { $srcExt = $found.FullName }
}

if ($srcExt -and (Test-Path $srcExt)) {
    Copy-Item -Path "$srcExt\*" -Destination $destDir -Recurse -Force
    Write-Host ""
    Write-Host "==========================================================" -ForegroundColor Green
    Write-Host "  CAP NHAT THANH CONG TIEN ICH LEN PHIEN BAN MOI NHAT!" -ForegroundColor Green
    Write-Host "  - Toan bo MAT KHAU va THONG TIN da luu DUOC BAO TON 100%." -ForegroundColor Green
    Write-Host "  - Khong can go cai dat hay lam lai bat cu thao tac nao." -ForegroundColor Green
    Write-Host "==========================================================" -ForegroundColor Green
} else {
    Write-Host "[!] Khong tim thay thu muc tien ich trong goi tai ve." -ForegroundColor Red
}

if (Test-Path $tempZip) { Remove-Item $tempZip -Force }
if (Test-Path $tempExtract) { Remove-Item $tempExtract -Recurse -Force }

Write-Host ""
Write-Host "Hay mo chrome://extensions va bam nut [Reload / Lam moi] o goc tien ich la xong!" -ForegroundColor Yellow
Write-Host ""
Write-Host "Nhan Enter de dong cua so..." -ForegroundColor Gray
Read-Host

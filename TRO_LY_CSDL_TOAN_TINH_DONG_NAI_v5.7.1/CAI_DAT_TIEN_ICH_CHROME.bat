@echo off
title CAI DAT TIEN ICH CHROME - TOAN TINH DONG NAI v5.7.1
cls
echo ====================================================================
echo   TRO LY TU DONG CSDL - BAN TOAN TINH DONG NAI (v5.7.1)
echo   Tac quyen: (c) 2026 Thay Nong Van Hung va Cong dong AI Giao duc Dong Nai
echo ====================================================================
echo.
set EXT_DIR=%~dp0chrome_extension
echo [*] DUONG DAN THU MUC TIEN ICH TREN MAY TINH:
echo     "%EXT_DIR%"
echo.
echo %EXT_DIR%| clip
echo  --^> [DA TU DONG SAO CHEP DUONG DAN TREN VAO CLIPBOARD!]
echo.
echo --------------------------------------------------------------------
echo 1. Dang mo thu muc tien ich trong may tinh...
explorer "%EXT_DIR%"
echo.
echo ====================================================================
echo   HUONG DAN 4 BUOC CAI DAT VAO GOOGLE CHROME / COC COC:
echo ====================================================================
echo.
echo   [BUOC 1] Mo Chrome, go vao thanh dia chi: chrome://extensions
echo            Bat cong tac "Developer mode" (Che do nha phat trien) o goc phai.
echo.
echo   [BUOC 2] Bam nut "Load unpacked" (Tai tien ich da giai nen) o goc trai,
echo            DAN duong dan vua copy hoac CHON thu muc "chrome_extension".
echo.
echo   [BUOC 3] Nhan bieu tuong Tien ich o goc phai Chrome, mo "Cau hinh ca nhan":
echo            Chon Cap hoc, Phuong/Xa, Truong; nhap Ho ten, SDT, Mat khau -> Luu.
echo            (Moi thong tin chi luu cuc bo 100%% tren trinh duyet cua Thay/Co).
echo.
echo   [BUOC 4] Mo trang https://truong.dongnai.edu.vn/Login.aspx:
echo            Tien ich tu dien tai khoan; Thay/Co tu nhin va go ma CAPTCHA roi Enter!
echo ====================================================================
echo.
pause

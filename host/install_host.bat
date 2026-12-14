@echo off
rem Registers the native host for Chrome and Edge (all users) and applies the Chrome print policy.
rem Run as administrator. Works from any folder: it registers the manifest next to this file.
setlocal

net session >nul 2>&1
if errorlevel 1 (
    echo Please run this file as administrator.
    pause
    exit /b 1
)

set "HOST=com.my_system.printer_switcher"
set "MANIFEST=%~dp0host_manifest.json"

reg add "HKLM\Software\Google\Chrome\NativeMessagingHosts\%HOST%" /ve /t REG_SZ /d "%MANIFEST%" /f
reg add "HKLM\Software\Microsoft\Edge\NativeMessagingHosts\%HOST%" /ve /t REG_SZ /d "%MANIFEST%" /f

rem Makes Chrome's print dialog start on the Windows default printer instead of the last one used.
rem Chrome will show "Managed by your organization".
reg add "HKLM\SOFTWARE\Policies\Google\Chrome" /v PrintPreviewUseSystemDefaultPrinter /t REG_DWORD /d 1 /f

echo.
echo Done. Restart Chrome (and check chrome://policy) before testing.
pause

@echo off
rem Removes what install_host.bat created. Run as administrator.
setlocal

net session >nul 2>&1
if errorlevel 1 (
    echo Please run this file as administrator.
    pause
    exit /b 1
)

set "HOST=com.my_system.printer_switcher"

reg delete "HKLM\Software\Google\Chrome\NativeMessagingHosts\%HOST%" /f
reg delete "HKLM\Software\Microsoft\Edge\NativeMessagingHosts\%HOST%" /f
reg delete "HKLM\SOFTWARE\Policies\Google\Chrome" /v PrintPreviewUseSystemDefaultPrinter /f

echo.
echo Done. Restart Chrome.
pause

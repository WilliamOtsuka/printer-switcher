; Inno Setup 6.3+ script. Build: open in Inno Setup and press Compile (or run ISCC.exe).
; Installs the native host for all users and (optionally) applies the Chrome print policy.

#define AppName "URL Printer Switcher Host"
#define HostName "com.my_system.printer_switcher"

[Setup]
AppId={{B5C3E0A2-6B1F-4A52-9D1E-3F5A7C2E8D41}
AppName={#AppName}
AppVersion=1.3
DefaultDirName={commonpf}\PrinterSwitcher
DisableProgramGroupPage=yes
PrivilegesRequired=admin
; Run in 64-bit mode on 64-bit Windows so HKLM\Software is the 64-bit registry view that Chrome reads.
ArchitecturesInstallIn64BitMode=x64compatible
OutputDir=output
OutputBaseFilename=PrinterSwitcherSetup
Compression=lzma
SolidCompression=yes
UninstallDisplayName={#AppName}

[Tasks]
Name: "chromepolicy"; Description: "Make Chrome's print dialog use the Windows default printer (sets the Chrome policy PrintPreviewUseSystemDefaultPrinter; Chrome will show ""Managed by your organization"")"; GroupDescription: "Chrome settings:"

[Files]
Source: "..\host\run.bat"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\host\switch_printer.ps1"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\host\host_manifest.json"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\extension\*"; DestDir: "{app}\extension"; Flags: ignoreversion recursesubdirs createallsubdirs

[Registry]
; Native messaging host registration (Chrome and Edge, all users). The manifest uses a path relative to itself.
Root: HKLM; Subkey: "Software\Google\Chrome\NativeMessagingHosts\{#HostName}"; ValueType: string; ValueName: ""; ValueData: "{app}\host_manifest.json"; Flags: uninsdeletekey
Root: HKLM; Subkey: "Software\Microsoft\Edge\NativeMessagingHosts\{#HostName}"; ValueType: string; ValueName: ""; ValueData: "{app}\host_manifest.json"; Flags: uninsdeletekey
; Chrome policy: print dialog starts on the system default printer.
Root: HKLM; Subkey: "SOFTWARE\Policies\Google\Chrome"; ValueType: dword; ValueName: "PrintPreviewUseSystemDefaultPrinter"; ValueData: 1; Flags: uninsdeletevalue; Tasks: chromepolicy

[Setup]
InfoAfterFile=after_install.txt

[Run]
Filename: "{cmd}"; Parameters: "/c start chrome chrome://extensions"; Description: "Abrir chrome://extensions"; Flags: postinstall nowait skipifsilent runhidden
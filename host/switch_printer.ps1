# Native messaging host: lists printers and switches the Windows default printer.
# stdout is reserved for the Chrome protocol: never use Write-Host / Write-Output in this file.
$ErrorActionPreference = 'Stop'

function Send-ChromeMessage {
    param([Parameter(Mandatory)][string]$Message)
    $bytes = [System.Text.Encoding]::UTF8.GetBytes($Message)
    $lengthBytes = [BitConverter]::GetBytes([int]$bytes.Length)
    $stdout = [Console]::OpenStandardOutput()
    $stdout.Write($lengthBytes, 0, 4)
    $stdout.Write($bytes, 0, $bytes.Length)
    $stdout.Flush()
}

function Send-Response {
    param([Parameter(Mandatory)]$Object)
    Send-ChromeMessage -Message (ConvertTo-Json -InputObject $Object -Compress -Depth 4)
}

# A single Read() may return fewer bytes than requested, so read in a loop.
function Read-Exact {
    param([System.IO.Stream]$Stream, [int]$Count)
    $buffer = New-Object byte[] $Count
    $offset = 0
    while ($offset -lt $Count) {
        $read = $Stream.Read($buffer, $offset, $Count - $offset)
        if ($read -le 0) { throw 'Unexpected end of input' }
        $offset += $read
    }
    return ,$buffer
}

# Since Windows 10, "Let Windows manage my default printer" changes the default back to the
# last printer used. LegacyDefaultPrinterMode=1 (per user, no admin needed) turns that off.
function Enable-LegacyDefaultPrinterMode {
    try {
        $key = 'HKCU:\Software\Microsoft\Windows NT\CurrentVersion\Windows'
        $current = (Get-ItemProperty -Path $key -Name LegacyDefaultPrinterMode -ErrorAction SilentlyContinue).LegacyDefaultPrinterMode
        if ($current -ne 1) {
            Set-ItemProperty -Path $key -Name LegacyDefaultPrinterMode -Value 1 -Type DWord
        }
    }
    catch {
        # Not fatal: switching still works, Windows may just revert it later.
    }
}

try {
    $stdin = [Console]::OpenStandardInput()
    $header = Read-Exact -Stream $stdin -Count 4
    $length = [BitConverter]::ToInt32($header, 0)
    if ($length -le 0 -or $length -gt 1048576) { throw "Invalid message length: $length" }

    $payload = Read-Exact -Stream $stdin -Count $length
    $json = [System.Text.Encoding]::UTF8.GetString($payload) | ConvertFrom-Json

    if ($json.action -eq 'list') {
        $names = @(Get-CimInstance -ClassName Win32_Printer | Select-Object -ExpandProperty Name)
        Send-Response @{ status = 'ok'; printers = $names }
    }
    elseif ($json.printer) {
        Enable-LegacyDefaultPrinterMode

        # Compare in PowerShell instead of a WQL filter: names with quotes or backslashes
        # (e.g. \\server\printer) would break the filter.
        $printer = Get-CimInstance -ClassName Win32_Printer |
            Where-Object { $_.Name -eq $json.printer } |
            Select-Object -First 1

        if (-not $printer) {
            Send-Response @{ status = 'error'; message = "Printer not found: $($json.printer)" }
        }
        elseif ($printer.Default) {
            Send-Response @{ status = 'ok'; changed = $false }
        }
        else {
            $result = Invoke-CimMethod -InputObject $printer -MethodName SetDefaultPrinter
            if ($result.ReturnValue -eq 0) {
                Send-Response @{ status = 'ok'; changed = $true }
            }
            else {
                Send-Response @{ status = 'error'; message = "SetDefaultPrinter returned $($result.ReturnValue)" }
            }
        }
    }
    else {
        Send-Response @{ status = 'error'; message = 'Unknown request' }
    }
}
catch {
    # Always answer, otherwise Chrome only reports "Native host has exited".
    try { Send-Response @{ status = 'error'; message = $_.Exception.Message } } catch { }
}

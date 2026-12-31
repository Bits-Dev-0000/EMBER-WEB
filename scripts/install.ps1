$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$bin = Join-Path $env:USERPROFILE '.ember\bin'

New-Item -ItemType Directory -Force -Path $bin | Out-Null
Copy-Item (Join-Path $root 'emberc.exe') $bin -Force
Copy-Item (Join-Path $root 'forge.exe') $bin -Force

$changed = $false
$key = [Microsoft.Win32.Registry]::CurrentUser.OpenSubKey('Environment', $true)
try {
    $userPath = [string]$key.GetValue('Path', '', [Microsoft.Win32.RegistryValueOptions]::DoNotExpandEnvironmentNames)
    if (($userPath -split ';') -notcontains $bin) {
        $newPath = if ([string]::IsNullOrEmpty($userPath)) { $bin } else { "$userPath;$bin" }
        $key.SetValue('Path', $newPath, [Microsoft.Win32.RegistryValueKind]::ExpandString)
        $changed = $true
    }
} finally {
    $key.Close()
}

if ($changed) {
    # Notify Explorer so terminals opened after this pick up the new PATH without signing out.
    Add-Type -Namespace EmberInstall -Name Native -MemberDefinition @'
[DllImport("user32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
public static extern IntPtr SendMessageTimeout(IntPtr hWnd, uint Msg, UIntPtr wParam, string lParam, uint fuFlags, uint uTimeout, out UIntPtr lpdwResult);
'@
    $result = [UIntPtr]::Zero
    [EmberInstall.Native]::SendMessageTimeout([IntPtr]0xffff, 0x001A, [UIntPtr]::Zero, 'Environment', 2, 5000, [ref]$result) | Out-Null
}

if (($env:Path -split ';') -notcontains $bin) {
    $env:Path = "$bin;$env:Path"
}

Write-Host "Installed emberc and forge to $bin. Open a new terminal to refresh PATH."

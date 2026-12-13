# Windows packaged-launch checks (CI, windows-latest): unpacked app, silent per-user install, portable exe.
param([string]$Version)
$ErrorActionPreference = 'Stop'
$rel = Join-Path $PSScriptRoot '..\release'
$out = Join-Path $env:RUNNER_TEMP 'win-selftest'; New-Item -ItemType Directory -Force $out | Out-Null
$fail = 0
function Run-SelfTest($exe, $name) {
  $json = Join-Path $out "$name.json"
  $p = Start-Process -FilePath $exe -ArgumentList "--self-test=$json" -PassThru -Wait
  if (Test-Path $json) { $r = Get-Content $json -Raw | ConvertFrom-Json } else { $r = $null }
  if ($r -and $r.ok) { Write-Host "::notice title=$name::packaged launch ok (exit $($p.ExitCode))" } else { Write-Host "::error title=$name::self-test failed (exit $($p.ExitCode)) $(if (Test-Path $json) { (Get-Content $json -Raw) -replace "`r?`n",' ' })"; $script:fail = 1 }
}
$setup = Join-Path $rel "Fluke-Atlas-v$Version-Windows-x64-Setup.exe"
$portable = Join-Path $rel "Fluke-Atlas-v$Version-Windows-x64-Portable.exe"
foreach ($f in @($setup, $portable)) { if (-not (Test-Path $f)) { Write-Host "::error title=artifact::missing $f"; exit 1 } }
$vi = (Get-Item $setup).VersionInfo; Write-Host "Setup version info: $($vi.ProductName) $($vi.ProductVersion) $($vi.FileDescription)"
Run-SelfTest (Join-Path $rel 'win-unpacked\Fluke Atlas.exe') 'unpacked'
$dest = Join-Path $env:RUNNER_TEMP 'FlukeAtlasInstall'
Start-Process -FilePath $setup -ArgumentList '/S', "/D=$dest" -Wait
$installed = Join-Path $dest 'Fluke Atlas.exe'
if (Test-Path $installed) {
  $iv = (Get-Item $installed).VersionInfo
  Write-Host "Installed exe: $($iv.ProductName) $($iv.ProductVersion) company=$($iv.CompanyName)"
  if ($iv.ProductVersion -notlike "$Version*") { Write-Host "::error title=version::installed ProductVersion $($iv.ProductVersion) != $Version"; $fail = 1 }
  Run-SelfTest $installed 'installed'
  $lnk = Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs\Fluke Atlas.lnk'
  if (Test-Path $lnk) { Write-Host "::notice title=install::Start menu shortcut created" } else { Write-Host "::warning title=install::Start menu shortcut not found at $lnk" }
} else { Write-Host "::error title=install::silent install did not produce $installed"; $fail = 1 }
Run-SelfTest $portable 'portable'
$sig = Get-AuthenticodeSignature $setup; Write-Host "Authenticode status (expected NotSigned without a certificate): $($sig.Status)"
"$($sig.Status)" | Out-File (Join-Path $out 'signature.txt')
exit $fail

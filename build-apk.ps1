param(
    [string]$OutputDirectory = (Split-Path -Parent $PSScriptRoot),
    [string]$JavaHome = $env:JAVA_HOME,
    [string]$AndroidSdk = $env:ANDROID_HOME
)
$ErrorActionPreference = 'Stop'
$projectDir = $PSScriptRoot
$mobileDir = Join-Path $projectDir 'mobile'
if (!$JavaHome -or !(Test-Path -LiteralPath (Join-Path $JavaHome 'bin/java.exe'))) {
    $jdk = Get-ChildItem -LiteralPath (Join-Path $projectDir '.android-toolchain') -Directory -Filter 'jdk-*' -ErrorAction SilentlyContinue | Where-Object { Test-Path -LiteralPath (Join-Path $_.FullName 'bin/java.exe') } | Select-Object -First 1
    if (!$jdk) { throw 'JDK 21 is required. Set JAVA_HOME or pass -JavaHome.' }
    $JavaHome = $jdk.FullName
}
if (!$AndroidSdk) { $AndroidSdk = Join-Path $env:LOCALAPPDATA 'Android/Sdk' }
if (!(Test-Path -LiteralPath $AndroidSdk)) { throw 'Android SDK missing. Pass -AndroidSdk.' }
$node = (Get-Command node.exe -ErrorAction SilentlyContinue).Source
if (!$node) { $node = 'C:/Program Files/nodejs/node.exe' }
$env:JAVA_HOME = $JavaHome
$env:ANDROID_HOME = $AndroidSdk
$env:ANDROID_SDK_ROOT = $AndroidSdk
$env:Path = (Join-Path $JavaHome 'bin') + ';' + (Split-Path -Parent $node) + ';' + $env:Path
$env:CI = 'true'
function Check-Exit([string]$Stage) { if ($LASTEXITCODE -ne 0) { throw "$Stage failed (exit $LASTEXITCODE)." } }
Push-Location $projectDir
try {
    if (!(Test-Path -LiteralPath 'mobile/node_modules/@capacitor/cli/bin/capacitor')) { throw 'Run npm ci in mobile first.' }
    & $node scripts/build-web.cjs
    Check-Exit 'Web build'
    Push-Location $mobileDir
    try { & $node node_modules/@capacitor/cli/bin/capacitor sync android; Check-Exit 'Android asset sync' } finally { Pop-Location }
    Push-Location (Join-Path $mobileDir 'android')
    try { & ./gradlew.bat --no-daemon assembleDebug; Check-Exit 'Android compilation' } finally { Pop-Location }
    $sourceApk = Join-Path $mobileDir 'android/app/build/outputs/apk/debug/app-debug.apk'
    & $node scripts/verify-apk.cjs $sourceApk
    Check-Exit 'Bundled web asset verification'
    $buildTools = Get-ChildItem -LiteralPath (Join-Path $AndroidSdk 'build-tools') -Directory | Where-Object { Test-Path -LiteralPath (Join-Path $_.FullName 'lib/apksigner.jar') } | Sort-Object Name -Descending | Select-Object -First 1
    if (!$buildTools) { throw 'Android APK signing verifier missing.' }
    & (Join-Path $JavaHome 'bin/java.exe') -jar (Join-Path $buildTools.FullName 'lib/apksigner.jar') verify $sourceApk
    Check-Exit 'APK signature verification'
    $previousApk = Join-Path $projectDir 'IsometricARPG.apk'
    if (Test-Path -LiteralPath $previousApk) {
        $legacyDir = Join-Path $projectDir 'dist/apk'
        New-Item -ItemType Directory -Force -Path $legacyDir | Out-Null
        $legacyCopy = Join-Path $legacyDir 'IsometricARPG-previous.apk'
        if (!(Test-Path -LiteralPath $legacyCopy)) { Copy-Item -LiteralPath $previousApk -Destination $legacyCopy }
    }
    Copy-Item -LiteralPath $sourceApk -Destination $previousApk -Force
    $version = (Get-Content -LiteralPath package.json -Raw | ConvertFrom-Json).version
    New-Item -ItemType Directory -Force -Path $OutputDirectory | Out-Null
    $destination = Join-Path $OutputDirectory "IsometricARPG-$version.apk"
    Copy-Item -LiteralPath $sourceApk -Destination $destination -Force
    $hash = (Get-FileHash -LiteralPath $destination -Algorithm SHA256).Hash.ToLower()
    "$hash  IsometricARPG-$version.apk" | Set-Content -LiteralPath ("$destination.sha256") -Encoding ascii
    Write-Output "APK ready: $destination"
    Write-Output "SHA-256: $hash"
} finally { Pop-Location }

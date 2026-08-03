# APK Builder Script
# This wraps the Isometric ARPG PWA into an Android APK using PWABuilder CLI

$ErrorActionPreference = "Stop"

# Setup Node.js path
$nodeRoot = "C:\Users\gokse\AppData\Local\nodejs\node-v20.18.0-win-x64"
$env:Path = "$nodeRoot;$env:Path"

# Project paths
$projectDir = "c:\Users\gokse\Desktop\IsometricGame"
$buildDir = "$env:TEMP\arpg-build"

Write-Host "=== Isometric ARPG - APK Builder ===" -ForegroundColor Cyan

# Step 1: Copy project to build directory
Write-Host "[1/4] Preparing project files..."
Remove-Item $buildDir -Recurse -Force -ErrorAction SilentlyContinue
Copy-Item $projectDir $buildDir -Recurse

# Step 2: Install PWABuilder CLI locally
Write-Host "[2/4] Installing PWABuilder CLI..."
cd $buildDir
npm init -y | Out-Null
npm install @pwabuilder/cli --save 2>&1 | Select-Object -Last 3

# Step 3: Generate Android package
Write-Host "[3/4] Generating Android APK..."
$manifestUrl = "file:///$($buildDir -replace '\\','/')/index.html"
Write-Host "  Source: $manifestUrl"

# Use npx to run pwabuilder
$npxPath = "$nodeRoot\npx.cmd"
& $npxPath pwabuilder --android --manifestUrl "$buildDir/index.html" --output "$buildDir\output" 2>&1

# Step 4: Copy APK to desktop
Write-Host "[4/4] Copying APK to desktop..."
$apk = Get-ChildItem "$buildDir\output" -Recurse -Filter "*.apk" | Select-Object -First 1
if ($apk) {
    Copy-Item $apk.FullName "$projectDir\IsometricARPG.apk" -Force
    Write-Host ""
    Write-Host "=== APK CREATED ===" -ForegroundColor Green
    Write-Host "Location: $projectDir\IsometricARPG.apk" -ForegroundColor Green
    Write-Host "Size: $([math]::Round($apk.Length/1MB, 2)) MB" -ForegroundColor Green
} else {
    Write-Host "APK generation failed. Check output above for errors." -ForegroundColor Red
}

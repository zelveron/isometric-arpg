param([switch]$NoOpen)
$ErrorActionPreference = 'Stop'
$gameRoot = Split-Path -Parent $PSScriptRoot
$nodeCommand = (Get-Command node -ErrorAction Stop).Source
$npmCommand = (Get-Command npm.cmd -ErrorAction Stop).Source
Push-Location -LiteralPath $gameRoot
try {
    & $npmCommand run build:web
    if ($LASTEXITCODE -ne 0) { throw 'The release build failed. The previous game files have been left in place.' }
    $gameAddress = 'http://127.0.0.1:4173'
    $runningRelease = $null
    try { $runningRelease = Invoke-RestMethod -Uri "$gameAddress/asset-manifest.json" -TimeoutSec 2 } catch {}
    if (-not $runningRelease) {
        $serverScript = Join-Path $gameRoot 'scripts\serve.cjs'
        $server = Start-Process -FilePath $nodeCommand -ArgumentList @('"' + $serverScript + '"') -WorkingDirectory $gameRoot -WindowStyle Hidden -PassThru
        for ($attempt = 0; $attempt -lt 20; $attempt++) {
            Start-Sleep -Milliseconds 250
            try { $runningRelease = Invoke-RestMethod -Uri "$gameAddress/asset-manifest.json" -TimeoutSec 1; break } catch {}
            if ($server.HasExited) { throw 'The preview could not start. Port 4173 may be used by another application.' }
        }
    }
    $builtRelease = Get-Content -LiteralPath (Join-Path $gameRoot 'dist\web\asset-manifest.json') -Raw | ConvertFrom-Json
    if (-not $runningRelease -or $runningRelease.revision -ne $builtRelease.revision) { throw 'The preview is serving a different build. Close its server and run this launcher again.' }
    Write-Host "Ready: v$($builtRelease.version) ($($builtRelease.revision)) at $gameAddress"
    if (-not $NoOpen) { Start-Process "$gameAddress/update.html" }
} finally { Pop-Location }

@echo off
setlocal enabledelayedexpansion
echo === Isometric ARPG - APK Builder ===

:: Find Android SDK
set ANDROID_SDK=
if exist "%LOCALAPPDATA%\Android\Sdk" set ANDROID_SDK=%LOCALAPPDATA%\Android\Sdk
if exist "C:\Android\Sdk" set ANDROID_SDK=C:\Android\Sdk
if exist "%PROGRAMFILES%\Android\Android Studio" set ANDROID_SDK=%LOCALAPPDATA%\Android\Sdk

if "%ANDROID_SDK%"=="" (
    echo ERROR: Android SDK not found!
    echo Common locations: %LOCALAPPDATA%\Android\Sdk
    dir "%LOCALAPPDATA%\Android" 2>nul
    pause
    exit /b 1
)
echo Android SDK: %ANDROID_SDK%

:: Setup Node.js
set NODE_PATH=C:\Users\gokse\AppData\Local\nodejs\node-v20.18.0-win-x64
set PATH=%NODE_PATH%;%PATH%

:: Project paths
set PROJECT_DIR=C:\Users\gokse\Desktop\IsometricGame
set BUILD_DIR=%TEMP%\arpg-apk-build

echo.
echo [1/5] Setting up Capacitor project...
rmdir /s /q "%BUILD_DIR%" 2>nul
mkdir "%BUILD_DIR%"
cd /d "%BUILD_DIR%"

:: Init npm project
call npm init -y

:: Install Capacitor
echo [2/5] Installing Capacitor...
call npm install @capacitor/core @capacitor/cli @capacitor/android

:: Init Capacitor
echo [3/5] Initializing Android project...
call npx cap init "Isometric ARPG" "com.zelveron.arpg" --web-dir=www

:: Copy game files
echo [4/5] Copying game files...
mkdir www 2>nul
xcopy /E /Y "%PROJECT_DIR%\index.html" "www\" >nul
xcopy /E /Y "%PROJECT_DIR%\manifest.json" "www\" >nul
xcopy /E /Y "%PROJECT_DIR%\sw.js" "www\" >nul
xcopy /E /Y "%PROJECT_DIR%\icon-192.png" "www\" >nul
xcopy /E /Y "%PROJECT_DIR%\icon-512.png" "www\" >nul
xcopy /E /Y /I "%PROJECT_DIR%\js" "www\js" >nul

:: Add Android platform
call npx cap add android

:: Build APK
echo [5/5] Building APK...
cd android
call gradlew assembleDebug

:: Copy APK to desktop
for /r "app\build\outputs\apk\debug" %%f in (*.apk) do (
    copy /Y "%%f" "%PROJECT_DIR%\IsometricARPG.apk"
    echo.
    echo ============================================
    echo   APK CREATED SUCCESSFULLY!
    echo   %PROJECT_DIR%\IsometricARPG.apk
    echo ============================================
)

cd /d "%PROJECT_DIR%"
pause

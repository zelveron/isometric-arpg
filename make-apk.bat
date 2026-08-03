@echo off
setlocal enabledelayedexpansion
echo === Isometric ARPG - APK Builder ===

set SDK=%LOCALAPPDATA%\Android\Sdk
set BUILD=%TEMP%\arpg-apk-build
set PROJECT=%USERPROFILE%\Desktop\IsometricGame
set NODE=%LOCALAPPDATA%\nodejs\node-v20.18.0-win-x64

:: Add Node.js to PATH
set PATH=%NODE%;%PATH%

:: Find Java from Android Studio
if exist "C:\Program Files\Android\Android Studio\jbr" (
    set JAVA_HOME=C:\Program Files\Android\Android Studio\jbr
) else if exist "C:\Program Files\Android\Android Studio\jre" (
    set JAVA_HOME=C:\Program Files\Android\Android Studio\jre
)
set PATH=%JAVA_HOME%\bin;%PATH%

echo Android SDK: %SDK%
echo JAVA_HOME: %JAVA_HOME%
echo Node: %NODE%
echo.

:: Check if we need a compatible JDK for Gradle
"%JAVA_HOME%\bin\java.exe" -version 2>&1 | findstr "version" > %TEMP%\java-ver.txt
set /p JVER=<%TEMP%\java-ver.txt
echo Java: %JVER%

:: Download JDK 21 if current JDK is too new for Gradle
set JDK21=%TEMP%\jdk21
if not exist "%JDK21%\bin\java.exe" (
    echo Downloading JDK 21 for Gradle compatibility...
    powershell -Command "Invoke-WebRequest -Uri 'https://github.com/adoptium/temurin21-binaries/releases/download/jdk-21.0.9%%2B10/OpenJDK21U-jdk_x64_windows_hotspot_21.0.9_10.zip' -OutFile '%TEMP%\jdk21.zip'" 2>&1
    powershell -Command "Expand-Archive -Path '%TEMP%\jdk21.zip' -DestinationPath '%TEMP%\jdk21-tmp' -Force" 2>&1
    for /d %%d in (%TEMP%\jdk21-tmp\*) do move "%%d" "%JDK21%" 2>nul
)

:: Set Gradle Java home (use JDK21 which supports source level 21)
set GRADLE_JAVA_HOME=%JDK21%
if exist "%JDK21%\bin\java.exe" (
    echo Using JDK 21 for Gradle: %GRADLE_JAVA_HOME%
) else (
    set GRADLE_JAVA_HOME=
    echo WARNING: JDK 21 not found, trying system JDK
)

:: Step 1
echo [1/5] Setting up Capacitor project...
rmdir /s /q "%BUILD%" 2>nul
mkdir "%BUILD%"
cd /d "%BUILD%"
call npm init -y >nul 2>&1

:: Step 2
echo [2/5] Installing Capacitor...
call npm install @capacitor/core @capacitor/cli @capacitor/android 2>&1

:: Step 3
echo [3/5] Initializing Capacitor...
echo n | call npx cap init "Isometric ARPG" "com.arpg.isometric" --web-dir=www 2>&1

:: Step 4
echo [4/5] Copying game files...
mkdir www 2>nul
xcopy /e /y "%PROJECT%\index.html" "www\" >nul 2>&1
xcopy /e /y "%PROJECT%\manifest.json" "www\" >nul 2>&1
xcopy /e /y "%PROJECT%\sw.js" "www\" >nul 2>&1
xcopy /e /y "%PROJECT%\icon-192.png" "www\" >nul 2>&1
xcopy /e /y "%PROJECT%\icon-512.png" "www\" >nul 2>&1
xcopy /e /y /i "%PROJECT%\js" "www\js" >nul 2>&1

:: Step 5
echo [5/5] Building APK...
echo n | call npx cap add android 2>&1
set ANDROID_SDK_ROOT=%SDK%
cd android

:: Set Gradle properties
echo android.useAndroidX=true> gradle.properties
echo android.enableJetifier=true>> gradle.properties
echo org.gradle.jvmargs=-Xmx2048m>> gradle.properties
if defined GRADLE_JAVA_HOME (
    set GRADLE_PATH=!GRADLE_JAVA_HOME:\=/!
    echo org.gradle.java.home=!GRADLE_PATH!>> gradle.properties
    echo Gradle Java home: !GRADLE_PATH!
)

call gradlew.bat assembleDebug 2>&1

:: Result
echo.
if exist "app\build\outputs\apk\debug\app-debug.apk" (
    copy /y "app\build\outputs\apk\debug\app-debug.apk" "%PROJECT%\IsometricARPG.apk" >nul
    echo === APK CREATED ===
    echo Location: %PROJECT%\IsometricARPG.apk
) else (
    echo === Build failed ===
    dir /s "app\build\outputs" 2>nul
)

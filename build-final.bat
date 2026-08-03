@echo off
cd /d "C:\Users\gokse\AppData\Local\Temp\arpg-apk-build\android"

:: Fix duplicate Kotlin
echo.>> app\build.gradle
echo // Fix duplicate Kotlin classes>> app\build.gradle
echo configurations.all {>> app\build.gradle
echo     exclude group: 'org.jetbrains.kotlin', module: 'kotlin-stdlib-jdk7'>> app\build.gradle
echo     exclude group: 'org.jetbrains.kotlin', module: 'kotlin-stdlib-jdk8'>> app\build.gradle
echo }>> app\build.gradle

:: Set up env
set JAVA_HOME=C:\Users\gokse\AppData\Local\Temp\jdk21
set PATH=%JAVA_HOME%\bin;%PATH%
set ANDROID_SDK_ROOT=C:\Users\gokse\AppData\Local\Android\Sdk

:: Write gradle properties
echo android.useAndroidX=true> gradle.properties
echo android.enableJetifier=true>> gradle.properties
echo org.gradle.java.home=C:/Users/gokse/AppData/Local/Temp/jdk21>> gradle.properties
echo org.gradle.jvmargs=-Xmx2048m>> gradle.properties

:: Build
echo Building APK...
call gradlew.bat assembleDebug

:: Copy APK
if exist "app\build\outputs\apk\debug\app-debug.apk" (
    copy /y "app\build\outputs\apk\debug\app-debug.apk" "C:\Users\gokse\Desktop\IsometricGame\IsometricARPG.apk"
    echo.
    echo === SUCCESS! APK created ===
    echo C:\Users\gokse\Desktop\IsometricGame\IsometricARPG.apk
) else (
    echo.
    echo === Build failed ===
)
pause

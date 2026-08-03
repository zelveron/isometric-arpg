@echo off
cd /d "C:\Users\gokse\AppData\Local\Temp\arpg-apk-build\android"
echo.>> app\build.gradle
echo // Fix duplicate Kotlin classes>> app\build.gradle
echo configurations.all {>> app\build.gradle
echo     exclude group: 'org.jetbrains.kotlin', module: 'kotlin-stdlib-jdk7'>> app\build.gradle
echo     exclude group: 'org.jetbrains.kotlin', module: 'kotlin-stdlib-jdk8'>> app\build.gradle
echo }>> app\build.gradle
echo Done patching build.gradle

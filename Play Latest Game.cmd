@echo off
title Play Latest Isometric ARPG
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\play-latest.ps1"
if errorlevel 1 pause

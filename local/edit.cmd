@echo off
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File "%~dp0edit-server.ps1"
if errorlevel 1 pause

@echo off
setlocal
powershell -ExecutionPolicy Bypass -File "%~dp0mvnw.ps1" %*
endlocal

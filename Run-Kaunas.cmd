@echo off
setlocal
title Kaunas 3D local server
cd /d "%~dp0" || goto failed
set "PORT=8773"
set "NODE_EXE=node.exe"
if exist "%ProgramFiles%\nodejs\node.exe" set "NODE_EXE=%ProgramFiles%\nodejs\node.exe"
"%NODE_EXE%" --version || goto failed
echo Starting Kaunas 3D...
"%NODE_EXE%" tools\serve.js . 8773 127.0.0.1 --open-city
if errorlevel 1 goto failed
exit /b 0
:failed
echo Kaunas 3D could not start. Check the error above.
pause
exit /b 1

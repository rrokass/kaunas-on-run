@echo off
setlocal
title Kaunas 3D local server
cd /d "%~dp0" || goto failed
if /i not "%~1"=="--server" if exist "city\Kaunas-3D.html" goto portable
set "PORT=8773"
set "NODE_EXE=node.exe"
if exist "%ProgramFiles%\nodejs\node.exe" set "NODE_EXE=%ProgramFiles%\nodejs\node.exe"
"%NODE_EXE%" --version || goto portable
echo Starting Kaunas 3D...
"%NODE_EXE%" tools\serve.js . 8773 127.0.0.1 --open-city
if errorlevel 1 goto portable
exit /b 0
:portable
if not exist "city\Kaunas-3D.html" goto failed
echo Opening Kaunas 3D with embedded city data...
if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" (
  start "" "%ProgramFiles%\Google\Chrome\Application\chrome.exe" --new-window "%CD%\city\Kaunas-3D.html"
) else (
  start "" "%CD%\city\Kaunas-3D.html"
)
exit /b 0
:failed
echo Kaunas 3D could not start. Check the error above.
pause
exit /b 1

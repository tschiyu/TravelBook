@echo off
setlocal
cd /d "%~dp0"
echo TravelBook V1.4.1 - GitHub Sync and Safe Release
echo Mode 1: Sync + release. Mode 2: Sync only.
where py >nul 2>nul
if errorlevel 1 (
  echo Python 3 launcher not found. Install Python first.
  pause
  exit /b 1
)
py -3 -X utf8 scripts\update.py %*
set RESULT=%ERRORLEVEL%
pause
exit /b %RESULT%

@echo off
setlocal
cd /d "%~dp0"
echo TravelBook V3.0.1 - GitHub Sync and Safe Release
echo Enter Git working directory and confirm once.
echo Sync-only: update.bat --sync-only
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

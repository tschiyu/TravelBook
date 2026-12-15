@echo off
cd /d "%~dp0"
if not exist cloud-config.js copy /Y cloud-config.example.js cloud-config.js >nul
where py >nul 2>nul
if %errorlevel%==0 (
  echo Open http://localhost:8000 in your browser.
  py -3 -m http.server 8000 --bind 127.0.0.1
) else (
  echo Open http://localhost:8000 in your browser.
  python -m http.server 8000 --bind 127.0.0.1
)
pause

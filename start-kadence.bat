@echo off
rem Kadence local server - double-click me instead of opening index.html directly.
rem Serving over http://localhost removes every file:// security quirk.
cd /d "%~dp0"
start "kadence-server" /min python -m http.server 8080
timeout /t 1 /nobreak >nul
start "" http://localhost:8080/
echo.
echo  Kadence is running at http://localhost:8080
echo  Keep this window open while using the app.
echo  To stop: close this window and the minimized "kadence-server" window.
echo.
pause
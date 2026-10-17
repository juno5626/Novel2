@echo off
title Mobile Novel Viewer
cd /d "%~dp0"
if not exist "server.js" cd /d "C:\Users\junon\OneDrive\Õ Tt\Hðø˜Dð\reader"
if not exist "server.js" cd /d "C:\Users\junon\Desktop\reader"

echo ======================================================
echo   Mobile Web Novel Viewer
echo ======================================================
echo.

:: Clean up any existing process on port 3000 to prevent conflicts
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :3000 ^| findstr LISTENING') do (
    taskkill /f /pid %%a >nul 2>&1
)

echo Starting server... Close this window to stop the server.
echo.

node server.js

pause

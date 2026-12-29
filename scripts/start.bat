@echo off
setlocal

for %%I in ("%~dp0..") do set "PROJECT_DIR=%%~fI"
set "SERVER_SCRIPT=%PROJECT_DIR%\serve-local.js"

if not exist "%SERVER_SCRIPT%" (
    echo Error: No se encontro serve-local.js en %PROJECT_DIR%
    pause
    exit /b 1
)

where node >nul 2>&1
if errorlevel 1 (
    echo Error: Node.js no esta instalado o no se encuentra en PATH.
    pause
    exit /b 1
)

powershell -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -Command "Start-Process -FilePath 'node' -ArgumentList '\"%SERVER_SCRIPT%\"' -WorkingDirectory '%PROJECT_DIR%' -WindowStyle Hidden"
timeout /t 2 /nobreak >nul
start "" "http://localhost:5500"

endlocal

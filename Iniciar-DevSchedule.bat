@echo off
setlocal

set "PROJECT_DIR=%~dp0"

if not exist "%PROJECT_DIR%serve-local.js" (
    for /f "delims=" %%F in ('dir /s /b "%USERPROFILE%\OneDrive\Escritorio\serve-local.js" 2^>nul') do (
        set "PROJECT_DIR=%%~dpF"
        goto :project_found
    )
)

:project_found
set "SERVER_SCRIPT=%PROJECT_DIR%serve-local.js"

if not exist "%SERVER_SCRIPT%" (
    echo No se encontro serve-local.js en:
    echo %PROJECT_DIR%
    pause
    exit /b 1
)

where node >nul 2>&1
if errorlevel 1 (
    echo Error: Node.js no esta instalado o no se encuentra en PATH.
    echo Descargalo desde https://nodejs.org/ e intentalo de nuevo.
    pause
    exit /b 1
)

powershell -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -Command "Start-Process -FilePath 'node' -ArgumentList '\"%SERVER_SCRIPT%\"' -WorkingDirectory '%PROJECT_DIR%' -WindowStyle Hidden"
timeout /t 2 /nobreak >nul
start "" "http://localhost:5500"

endlocal

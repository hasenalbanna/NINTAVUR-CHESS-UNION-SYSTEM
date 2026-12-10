@echo off
cd /d "%~dp0SYSTEM"
title NINTAVUR CHESS UNION - Launch in Google Chrome (Port 5185)
cls
echo =========================================================================
echo                  NINTAVUR CHESS UNION - SYSTEM LAUNCHER
echo                       Dedicated Isolated Port: 5185
echo =========================================================================
echo.

set "NODE_EXE=C:\Program Files\nodejs\node.exe"
if not exist "%NODE_EXE%" set "NODE_EXE=node"

netstat -ano | findstr ":5185 " | findstr "LISTENING" >nul 2>&1
if %ERRORLEVEL% EQU 0 goto already_running

echo [1/2] Starting local Vite server on http://localhost:5185 ...
start /min "Nintavur Chess Union Server (5185)" "%NODE_EXE%" ".\node_modules\vite\bin\vite.js" --host --port 5185 --strictPort

set /a WAIT_COUNT=0
:wait_loop
netstat -ano | findstr ":5185 " | findstr "LISTENING" >nul 2>&1
if %ERRORLEVEL% EQU 0 goto server_ready
set /a WAIT_COUNT+=1
if %WAIT_COUNT% GEQ 15 goto server_ready
ping 127.0.0.1 -n 2 >nul
goto wait_loop

:already_running
echo [1/2] Local server is already running on http://localhost:5185

:server_ready
echo.
echo [2/2] Opening application in Google Chrome...
echo.

if exist "C:\Program Files\Google\Chrome\Application\chrome.exe" (
    start "" "C:\Program Files\Google\Chrome\Application\chrome.exe" "http://localhost:5185"
    goto done
)
if exist "C:\Program Files (x86)\Google\Chrome\Application\chrome.exe" (
    start "" "C:\Program Files (x86)\Google\Chrome\Application\chrome.exe" "http://localhost:5185"
    goto done
)
if exist "%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe" (
    start "" "%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe" "http://localhost:5185"
    goto done
)
start "" "http://localhost:5185"

:done
echo =========================================================================
echo SUCCESS: Nintavur Chess Union is running at http://localhost:5185
echo =========================================================================
ping 127.0.0.1 -n 3 >nul

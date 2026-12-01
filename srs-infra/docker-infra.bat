@echo off
setlocal EnableDelayedExpansion

:: ==============================================================================
:: SRS Server - Windows Docker Infra Launcher (.bat)
:: Wraps docker-infra.sh for PowerShell, CMD, and Windows Explorer
:: ==============================================================================

set "SCRIPT_DIR=%~dp0"
set "SH_SCRIPT=%SCRIPT_DIR%docker-infra.sh"

set "GIT_BASH="
if exist "%ProgramFiles%\Git\bin\bash.exe" (
    set "GIT_BASH=%ProgramFiles%\Git\bin\bash.exe"
) else if exist "%ProgramFiles(x86)%\Git\bin\bash.exe" (
    set "GIT_BASH=%ProgramFiles(x86)%\Git\bin\bash.exe"
) else if exist "%LocalAppData%\Programs\Git\bin\bash.exe" (
    set "GIT_BASH=%LocalAppData%\Programs\Git\bin\bash.exe"
) else if exist "%UserProfile%\scoop\apps\git\current\bin\bash.exe" (
    set "GIT_BASH=%UserProfile%\scoop\apps\git\current\bin\bash.exe"
)

if not defined GIT_BASH (
    echo [ERR] Git Bash not found. Run setup-requirements.bat first to install prerequisites.
    exit /b 1
)

"%GIT_BASH%" "%SH_SCRIPT%" %*
set "EXIT_CODE=%ERRORLEVEL%"

if "%~1"=="" if not defined TERM_PROGRAM if not defined WT_SESSION (
    echo.
    pause
)
exit /b %EXIT_CODE%

@echo off
setlocal EnableDelayedExpansion

:: ==============================================================================
:: SRS Server - Windows One-Click Requirements Setup Launcher (.bat)
:: Works via Double-Click in Explorer, PowerShell, or Command Prompt (CMD)
:: ==============================================================================

set "SCRIPT_DIR=%~dp0"
set "SH_SCRIPT=%SCRIPT_DIR%setup-requirements.sh"

:: 1. Locate Git Bash (avoid C:\Windows\System32\bash.exe WSL stub when no distro is installed)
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

:: 2. If Git for Windows is not installed yet, install it automatically via WinGet
if not defined GIT_BASH (
    echo [INFO] Git Bash not found. Installing Git for Windows first via winget...
    where winget >nul 2>&1
    if !ERRORLEVEL! EQU 0 (
        winget install --id Git.Git -e --accept-source-agreements --accept-package-agreements
    ) else (
        echo [ERR] Neither Git Bash nor winget was found on this Windows machine.
        echo       Please install Git for Windows from https://git-scm.com/download/win and try again.
        goto :end_error
    )

    :: Re-check after installation
    if exist "%ProgramFiles%\Git\bin\bash.exe" (
        set "GIT_BASH=%ProgramFiles%\Git\bin\bash.exe"
    ) else if exist "%LocalAppData%\Programs\Git\bin\bash.exe" (
        set "GIT_BASH=%LocalAppData%\Programs\Git\bin\bash.exe"
    )

    if not defined GIT_BASH (
        echo [ERR] Git was installed, but bash.exe could not be found in default directories.
        echo       Please reopen your terminal or run setup-requirements.bat again.
        goto :end_error
    )
)

:: 3. Run the unified setup-requirements.sh script inside Git Bash
"%GIT_BASH%" "%SH_SCRIPT%" %*
set "EXIT_CODE=%ERRORLEVEL%"

:: Pause only if double-clicked from Windows File Explorer (no args and not inside VS Code / Windows Terminal)
if "%~1"=="" if not defined TERM_PROGRAM if not defined WT_SESSION (
    echo.
    pause
)
exit /b %EXIT_CODE%

:end_error
if "%~1"=="" if not defined TERM_PROGRAM if not defined WT_SESSION (
    echo.
    pause
)
exit /b 1

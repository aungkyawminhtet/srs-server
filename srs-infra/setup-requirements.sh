#!/usr/bin/env bash

# ==============================================================================
# SRS Server - One-Click Requirements & Environment Setup Script
# Supports: macOS (Intel & Apple Silicon) and Windows (Git Bash / MSYS2 / WSL)
# ==============================================================================

set -e

# Colors for terminal output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
BOLD='\033[1m'
NC='\033[0m' # No Color

# Directories
INFRA_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$INFRA_DIR/.." && pwd)"

# Minimum required versions
REQUIRED_NODE_MAJOR=18
REQUIRED_NODE_MINOR=18

# Logging helpers
log_header() {
    echo ""
    echo -e "${CYAN}==================================================================${NC}"
    echo -e "${BOLD}${CYAN}  $1${NC}"
    echo -e "${CYAN}==================================================================${NC}"
}

log_step() {
    echo -e "\n${BOLD}${BLUE}==> $1${NC}"
}

log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[OK]${NC}   $1"
}

log_warn() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERR]${NC}  $1"
}

# ------------------------------------------------------------------------------
# 1. Detect Operating System & Refresh Environment PATHs
# ------------------------------------------------------------------------------
OS_PLATFORM="unknown"

detect_os() {
    case "${OSTYPE:-$(uname -s | tr '[:upper:]' '[:lower:]')}" in
        darwin*)
            OS_PLATFORM="macos"
            ;;
        msys*|cygwin*|mingw*|win32*)
            OS_PLATFORM="windows"
            ;;
        linux*)
            if grep -qi microsoft /proc/version 2>/dev/null; then
                OS_PLATFORM="wsl"
            else
                OS_PLATFORM="linux"
            fi
            ;;
        *)
            case "$(uname -s 2>/dev/null)" in
                Darwin*) OS_PLATFORM="macos" ;;
                MINGW*|MSYS*|CYGWIN*) OS_PLATFORM="windows" ;;
                Linux*)
                    if grep -qi microsoft /proc/version 2>/dev/null; then
                        OS_PLATFORM="wsl"
                    else
                        OS_PLATFORM="linux"
                    fi
                    ;;
            esac
            ;;
    esac

    if [ "$OS_PLATFORM" = "unknown" ]; then
        log_error "Unsupported operating system: ${OSTYPE:-unknown}. Supported: macOS and Windows."
        exit 1
    fi
}

refresh_paths() {
    if [ "$OS_PLATFORM" = "macos" ]; then
        # Ensure Homebrew & Node@20 paths are loaded on Apple Silicon & Intel Macs
        [ -x /opt/homebrew/bin/brew ] && eval "$(/opt/homebrew/bin/brew shellenv)"
        [ -x /usr/local/bin/brew ] && eval "$(/usr/local/bin/brew shellenv)"
        [ -d "/opt/homebrew/opt/node@20/bin" ] && export PATH="/opt/homebrew/opt/node@20/bin:$PATH"
        [ -d "/usr/local/opt/node@20/bin" ] && export PATH="/usr/local/opt/node@20/bin:$PATH"
        [ -d "/Applications/Docker.app/Contents/Resources/bin" ] && export PATH="/Applications/Docker.app/Contents/Resources/bin:$PATH"
    elif [ "$OS_PLATFORM" = "windows" ]; then
        # Add standard Windows install locations so newly installed tools work without restarting Git Bash
        local win_paths=(
            "/c/Program Files/Git/cmd"
            "/c/Program Files/nodejs"
            "/c/Program Files (x86)/nodejs"
            "/c/Program Files/Docker/Docker/resources/bin"
            "/c/ProgramData/DockerDesktop/version-bin"
            "/c/ProgramData/chocolatey/bin"
        )
        if [ -n "${LOCALAPPDATA:-}" ]; then
            local local_appdata_unix
            local_appdata_unix="$(cygpath -u "$LOCALAPPDATA" 2>/dev/null || echo "")"
            if [ -n "$local_appdata_unix" ]; then
                win_paths+=("$local_appdata_unix/Microsoft/WinGet/Links")
                win_paths+=("$local_appdata_unix/Programs/Git/cmd")
            fi
        fi
        if [ -n "${APPDATA:-}" ]; then
            local appdata_unix
            appdata_unix="$(cygpath -u "$APPDATA" 2>/dev/null || echo "")"
            [ -n "$appdata_unix" ] && win_paths+=("$appdata_unix/npm")
        fi
        if [ -n "${USERPROFILE:-}" ]; then
            local profile_unix
            profile_unix="$(cygpath -u "$USERPROFILE" 2>/dev/null || echo "")"
            [ -n "$profile_unix" ] && win_paths+=("$profile_unix/scoop/shims")
        fi

        for p in "${win_paths[@]}"; do
            if [ -d "$p" ] && [[ ":$PATH:" != *":$p:"* ]]; then
                export PATH="$p:$PATH"
            fi
        done
    fi
}

# ------------------------------------------------------------------------------
# 2. Package Manager Helpers (Homebrew on macOS / WinGet or Choco on Windows)
# ------------------------------------------------------------------------------
ensure_macos_homebrew() {
    refresh_paths
    if command -v brew >/dev/null 2>&1; then
        log_success "Homebrew is installed ($(brew --version | head -n 1))."
        return 0
    fi

    log_info "Homebrew not found. Installing Homebrew for macOS..."
    NONINTERACTIVE=1 /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
    refresh_paths

    if ! command -v brew >/dev/null 2>&1; then
        log_error "Homebrew installation failed. Please install from https://brew.sh and re-run."
        exit 1
    fi
    log_success "Homebrew installed successfully."
}

win_install_pkg() {
    local winget_id="$1"
    local choco_id="$2"
    local scoop_id="$3"
    local friendly_name="$4"

    if command -v winget.exe >/dev/null 2>&1; then
        log_info "Installing $friendly_name via Windows Package Manager (winget)..."
        winget.exe install --id "$winget_id" -e --accept-source-agreements --accept-package-agreements || true
    elif command -v choco.exe >/dev/null 2>&1 || command -v choco >/dev/null 2>&1; then
        log_info "Installing $friendly_name via Chocolatey..."
        choco install "$choco_id" -y
    elif command -v scoop >/dev/null 2>&1 && [ -n "$scoop_id" ]; then
        log_info "Installing $friendly_name via Scoop..."
        scoop install "$scoop_id"
    else
        log_error "No Windows package manager (winget, choco, or scoop) found to install $friendly_name."
        log_info "Tip: Windows 10/11 includes 'winget' via Microsoft 'App Installer' in Microsoft Store."
        exit 1
    fi
    refresh_paths
}

# ------------------------------------------------------------------------------
# 3. Individual Requirement Checks & Installers
# ------------------------------------------------------------------------------

# --- Git ---
check_git() {
    command -v git >/dev/null 2>&1
}

ensure_git() {
    log_step "Checking Git..."
    refresh_paths
    if check_git; then
        log_success "Git is installed ($(git --version))."
        return 0
    fi

    log_warn "Git is not installed. Installing Git..."
    case "$OS_PLATFORM" in
        macos)
            ensure_macos_homebrew
            brew install git
            ;;
        windows)
            win_install_pkg "Git.Git" "git" "git" "Git"
            ;;
        wsl|linux)
            sudo apt-get update -y && sudo apt-get install -y git curl
            ;;
    esac

    refresh_paths
    if check_git; then
        log_success "Git installed ($(git --version))."
    else
        log_error "Git installation could not be verified in PATH. Please restart your terminal and re-run."
        exit 1
    fi
}

ensure_git_identity() {
    local git_name git_email
    git_name="$(git config --global --get user.name 2>/dev/null || git config --get user.name 2>/dev/null || echo "")"
    git_email="$(git config --global --get user.email 2>/dev/null || git config --get user.email 2>/dev/null || echo "")"

    if [ -n "$git_name" ] && [ -n "$git_email" ]; then
        log_success "Git identity configured ($git_name <$git_email>)."
        return 0
    fi

    log_warn "Git 'user.name' or 'user.email' is not configured."
    if [ -t 0 ]; then
        if [ -z "$git_name" ]; then
            read -r -p "Enter your Git user.name: " git_name
            [ -n "$git_name" ] && git config --global user.name "$git_name"
        fi
        if [ -z "$git_email" ]; then
            read -r -p "Enter your Git user.email: " git_email
            [ -n "$git_email" ] && git config --global user.email "$git_email"
        fi
        log_success "Git identity saved ($(git config --global --get user.name) <$(git config --global --get user.email)>)."
    else
        log_info "Run: git config --global user.name \"Your Name\" && git config --global user.email \"you@example.com\""
    fi
}

# --- Node.js & npm ---
check_node_version() {
    if ! command -v node >/dev/null 2>&1; then
        return 1
    fi
    local ver
    ver="$(node -v 2>/dev/null | sed 's/^v//' | tr -d '\r')"
    local major minor
    major="$(echo "$ver" | cut -d. -f1)"
    minor="$(echo "$ver" | cut -d. -f2)"

    if [ -z "$major" ] || [ -z "$minor" ]; then
        return 1
    fi

    if [ "$major" -gt "$REQUIRED_NODE_MAJOR" ] || { [ "$major" -eq "$REQUIRED_NODE_MAJOR" ] && [ "$minor" -ge "$REQUIRED_NODE_MINOR" ]; }; then
        return 0
    fi
    return 1
}

ensure_node() {
    log_step "Checking Node.js (>= v${REQUIRED_NODE_MAJOR}.${REQUIRED_NODE_MINOR}.0) & npm..."
    refresh_paths

    if check_node_version && command -v npm >/dev/null 2>&1; then
        log_success "Node.js is compatible ($(node -v | tr -d '\r')), npm v$(npm -v | tr -d '\r')."
        return 0
    fi

    if command -v node >/dev/null 2>&1; then
        log_warn "Found Node.js $(node -v | tr -d '\r'), which is older than required v${REQUIRED_NODE_MAJOR}.${REQUIRED_NODE_MINOR}.0. Upgrading to Node.js LTS..."
    else
        log_warn "Node.js is not installed. Installing Node.js LTS..."
    fi

    case "$OS_PLATFORM" in
        macos)
            ensure_macos_homebrew
            brew install node@20 || brew upgrade node@20 || true
            brew link --overwrite --force node@20 >/dev/null 2>&1 || true
            ;;
        windows)
            win_install_pkg "OpenJS.NodeJS.LTS" "nodejs-lts" "nodejs-lts" "Node.js LTS"
            ;;
        wsl|linux)
            curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
            sudo apt-get install -y nodejs
            ;;
    esac

    refresh_paths
    if check_node_version && command -v npm >/dev/null 2>&1; then
        log_success "Node.js ready ($(node -v | tr -d '\r')), npm v$(npm -v | tr -d '\r')."
    else
        log_error "Node.js >= v${REQUIRED_NODE_MAJOR}.${REQUIRED_NODE_MINOR}.0 is still not detected in PATH."
        log_info "Please close and reopen your terminal (or install from https://nodejs.org) and run again."
        exit 1
    fi
}

# --- Docker & Docker Compose ---
has_docker_compose() {
    docker compose version >/dev/null 2>&1 || command -v docker-compose >/dev/null 2>&1
}

ensure_docker() {
    log_step "Checking Docker & Docker Compose..."
    refresh_paths

    if command -v docker >/dev/null 2>&1 && has_docker_compose; then
        log_success "Docker is installed ($(docker --version | tr -d '\r'))."
    else
        log_warn "Docker is not installed. Installing Docker Desktop..."
        case "$OS_PLATFORM" in
            macos)
                ensure_macos_homebrew
                brew install --cask docker
                ;;
            windows)
                win_install_pkg "Docker.DockerDesktop" "docker-desktop" "" "Docker Desktop"
                ;;
            wsl)
                log_error "Running inside WSL without Docker CLI."
                log_info "Please install Docker Desktop on Windows and enable 'WSL Integration' in Docker Desktop Settings -> Resources -> WSL Integration."
                exit 1
                ;;
            linux)
                curl -fsSL https://get.docker.com | sudo sh
                sudo usermod -aG docker "$USER" || true
                ;;
        esac
        refresh_paths
    fi

    if ! command -v docker >/dev/null 2>&1; then
        log_error "Docker CLI not found after installation."
        if [ "$OS_PLATFORM" = "windows" ]; then
            log_warn "Note: Fresh Docker Desktop installs on Windows may require signing out or restarting Windows once for WSL2 features."
        fi
        exit 1
    fi

    start_docker_daemon_if_needed
}

start_docker_daemon_if_needed() {
    if docker info >/dev/null 2>&1; then
        log_success "Docker daemon is running."
        return 0
    fi

    log_warn "Docker daemon is not running. Attempting to start Docker Desktop..."

    case "$OS_PLATFORM" in
        macos)
            open -a Docker || true
            ;;
        windows)
            local docker_exe=""
            if [ -f "/c/Program Files/Docker/Docker/Docker Desktop.exe" ]; then
                docker_exe="C:\\Program Files\\Docker\\Docker\\Docker Desktop.exe"
            elif [ -n "${ProgramFiles:-}" ] && [ -f "$(cygpath -u "$ProgramFiles")/Docker/Docker/Docker Desktop.exe" ]; then
                docker_exe="${ProgramFiles}\\Docker\\Docker\\Docker Desktop.exe"
            fi

            if [ -n "$docker_exe" ]; then
                powershell.exe -NoProfile -Command "Start-Process -FilePath '$docker_exe'" >/dev/null 2>&1 || true
            else
                log_warn "Could not locate 'Docker Desktop.exe' in default path. Please launch Docker Desktop manually."
            fi
            ;;
        linux)
            sudo systemctl start docker >/dev/null 2>&1 || true
            ;;
    esac

    log_info "Waiting for Docker Engine to become ready (up to 90 seconds)..."
    local waited=0
    local max_wait=90
    while [ "$waited" -lt "$max_wait" ]; do
        if docker info >/dev/null 2>&1; then
            echo ""
            log_success "Docker daemon is up and ready!"
            return 0
        fi
        echo -n "."
        sleep 3
        waited=$((waited + 3))
    done
    echo ""

    log_error "Docker daemon did not become ready within ${max_wait}s."
    log_info "Please open Docker Desktop manually, wait until the engine is running, and re-run this script."
    exit 1
}

# ------------------------------------------------------------------------------
# 4. Project Configuration, Dependencies & Infrastructure Startup
# ------------------------------------------------------------------------------
copy_env_clean_lf() {
    local src="$1"
    local dest="$2"
    local label="$3"

    if [ -f "$dest" ]; then
        # Strip any accidental Windows CRLF so bash `source` works cleanly on all platforms
        tr -d '\r' < "$dest" > "${dest}.tmp" && mv "${dest}.tmp" "$dest"
        log_success "$label already exists ($dest)."
    elif [ -f "$src" ]; then
        tr -d '\r' < "$src" > "$dest"
        log_success "Created $label from example ($dest)."
    else
        log_warn "No example file found at $src; skipping $label."
    fi
}

setup_project_files() {
    log_step "Preparing environment files & project directories..."

    # Normalize docker-infra.sh line endings & permissions so it works across Windows & macOS
    if [ -f "$INFRA_DIR/docker-infra.sh" ]; then
        tr -d '\r' < "$INFRA_DIR/docker-infra.sh" > "$INFRA_DIR/docker-infra.sh.tmp" && mv "$INFRA_DIR/docker-infra.sh.tmp" "$INFRA_DIR/docker-infra.sh"
        chmod +x "$INFRA_DIR/docker-infra.sh" 2>/dev/null || true
    fi

    # 1. Infra .env
    copy_env_clean_lf "$INFRA_DIR/.env.example" "$INFRA_DIR/.env" "srs-infra/.env"

    # 2. Server .env
    copy_env_clean_lf "$PROJECT_ROOT/.env.example" "$PROJECT_ROOT/.env" "srs-server/.env"

    # 3. Upload directories
    mkdir -p "$PROJECT_ROOT/uploads/instructors" \
             "$PROJECT_ROOT/uploads/programs" \
             "$PROJECT_ROOT/uploads/tutors"
    log_success "Verified upload directories under srs-server/uploads/."
}

install_npm_dependencies() {
    log_step "Installing srs-server Node.js dependencies..."
    cd "$PROJECT_ROOT"
    npm install
    log_success "npm packages installed successfully."
}

start_mongo_infra() {
    log_step "Starting MongoDB Docker infrastructure..."
    cd "$INFRA_DIR"
    bash "$INFRA_DIR/docker-infra.sh" start
}

# ------------------------------------------------------------------------------
# 5. Status / Diagnostic Check Mode (Read-Only)
# ------------------------------------------------------------------------------
run_status_check() {
    detect_os
    refresh_paths

    log_header "SRS Server - Requirements Status Check ($OS_PLATFORM)"

    # Git
    if check_git; then
        log_success "Git:            $(git --version | tr -d '\r')"
    else
        log_error   "Git:            NOT INSTALLED"
    fi

    # Node.js
    if command -v node >/dev/null 2>&1; then
        if check_node_version; then
            log_success "Node.js:        $(node -v | tr -d '\r') (>= v${REQUIRED_NODE_MAJOR}.${REQUIRED_NODE_MINOR}.0)"
        else
            log_warn    "Node.js:        $(node -v | tr -d '\r') (OUTDATED - need >= v${REQUIRED_NODE_MAJOR}.${REQUIRED_NODE_MINOR}.0)"
        fi
    else
        log_error   "Node.js:        NOT INSTALLED"
    fi

    # npm
    if command -v npm >/dev/null 2>&1; then
        log_success "npm:            v$(npm -v | tr -d '\r')"
    else
        log_error   "npm:            NOT INSTALLED"
    fi

    # Docker CLI
    if command -v docker >/dev/null 2>&1; then
        log_success "Docker CLI:     $(docker --version | tr -d '\r')"
    else
        log_error   "Docker CLI:     NOT INSTALLED"
    fi

    # Docker Compose
    if docker compose version >/dev/null 2>&1; then
        log_success "Docker Compose: $(docker compose version | tr -d '\r')"
    elif command -v docker-compose >/dev/null 2>&1; then
        log_success "Docker Compose: $(docker-compose --version | tr -d '\r')"
    else
        log_error   "Docker Compose: NOT INSTALLED"
    fi

    # Docker Daemon
    if command -v docker >/dev/null 2>&1 && docker info >/dev/null 2>&1; then
        log_success "Docker Daemon:  Running"
    else
        log_warn    "Docker Daemon:  Stopped / Not reachable"
    fi

    # Project files
    [ -f "$PROJECT_ROOT/.env" ] && log_success "Server .env:    Present" || log_warn "Server .env:    Missing (will be created on setup)"
    [ -f "$INFRA_DIR/.env" ]    && log_success "Infra .env:     Present" || log_warn "Infra .env:     Missing (will be created on setup)"
    [ -d "$PROJECT_ROOT/node_modules" ] && log_success "node_modules:   Installed" || log_warn "node_modules:   Not installed yet"

    echo ""
}

# ------------------------------------------------------------------------------
# 6. CLI Entrypoint & Usage
# ------------------------------------------------------------------------------
usage() {
    echo "Usage: $0 [command]"
    echo ""
    echo "Commands:"
    echo "  all | setup      Install all required software, configure .env, install npm deps & start MongoDB (default)"
    echo "  software         Only check and install system software (Git, Node.js LTS, Docker Desktop)"
    echo "  check | status   Check current status of all required tools without modifying anything"
    echo "  help | --help    Show this help message"
    echo ""
}

run_full_setup() {
    detect_os
    log_header "SRS Server - One-Click Setup (Detected OS: $OS_PLATFORM)"

    if [ "$OS_PLATFORM" = "macos" ]; then
        ensure_macos_homebrew
    fi

    ensure_git
    ensure_git_identity
    ensure_node
    ensure_docker
    setup_project_files
    install_npm_dependencies
    start_mongo_infra

    echo ""
    echo -e "${GREEN}==================================================================${NC}"
    echo -e "${BOLD}${GREEN}  All SRS Server Requirements & Infrastructure Are Ready!${NC}"
    echo -e "${GREEN}==================================================================${NC}"
    echo -e "  Next step — start the backend development server:"
    echo -e "    ${YELLOW}cd \"$PROJECT_ROOT\" && npm run dev${NC}"
    echo ""
    echo -e "  API Health Check URL: ${BLUE}http://localhost:4000${NC}"
    echo -e "${GREEN}==================================================================${NC}"
}

run_software_only() {
    detect_os
    log_header "SRS Server - System Software Setup (Detected OS: $OS_PLATFORM)"

    if [ "$OS_PLATFORM" = "macos" ]; then
        ensure_macos_homebrew
    fi

    ensure_git
    ensure_git_identity
    ensure_node
    ensure_docker

    echo ""
    log_success "All required system software (Git, Node.js, npm, Docker) is installed and ready!"
}

ACTION="${1:-all}"
case "$ACTION" in
    all|setup|install)
        run_full_setup
        ;;
    software|software-only|deps)
        run_software_only
        ;;
    check|status)
        run_status_check
        ;;
    help|-h|--help)
        usage
        ;;
    *)
        log_error "Unknown command: $ACTION"
        usage
        exit 1
        ;;
esac

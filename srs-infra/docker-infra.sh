#!/usr/bin/env bash

# Exit immediately if a command exits with a non-zero status
set -e

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Determine script directory
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

# Helper print functions
log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warn() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# 1. Check if Docker is installed
if ! command -v docker >/dev/null 2>&1; then
    log_error "Docker is not installed or not in PATH. Please install Docker first."
    exit 1
fi

# 2. Determine Docker Compose command
if docker compose version >/dev/null 2>&1; then
    DOCKER_COMPOSE="docker compose"
elif command -v docker-compose >/dev/null 2>&1; then
    DOCKER_COMPOSE="docker-compose"
else
    log_error "Neither 'docker compose' nor 'docker-compose' was found."
    exit 1
fi

# 3. Check if Docker daemon is running
check_docker_daemon() {
    if ! docker info >/dev/null 2>&1; then
        log_warn "Docker daemon is not running."
        if [[ "$OSTYPE" == "darwin"* ]]; then
            log_info "Attempting to start Docker Desktop on macOS..."
            open -a Docker || true
        elif [[ "$OSTYPE" == "msys"* || "$OSTYPE" == "cygwin"* || "$OSTYPE" == "mingw"* ]]; then
            log_info "Attempting to start Docker Desktop on Windows..."
            if [ -f "/c/Program Files/Docker/Docker/Docker Desktop.exe" ]; then
                powershell.exe -NoProfile -Command "Start-Process -FilePath 'C:\Program Files\Docker\Docker\Docker Desktop.exe'" >/dev/null 2>&1 || true
            fi
        fi

        if [[ "$OSTYPE" == "darwin"* || "$OSTYPE" == "msys"* || "$OSTYPE" == "cygwin"* || "$OSTYPE" == "mingw"* ]]; then
            log_info "Waiting for Docker daemon to become ready (up to 60s)..."
            for i in {1..30}; do
                if docker info >/dev/null 2>&1; then
                    log_success "Docker daemon is ready!"
                    return 0
                fi
                sleep 2
            done
        fi
        log_error "Docker daemon is still not running. Please start Docker and run this script again."
        exit 1
    fi
}

# 4. Prepare environment file
prepare_env() {
    if [ ! -f .env ]; then
        if [ -f .env.example ]; then
            log_info "Creating .env from .env.example..."
            tr -d '\r' < .env.example > .env
        else
            log_info "Creating default .env file..."
            cat <<EOF > .env
MONGO_PORT=27017
MONGO_INITDB_ROOT_USERNAME=admin
MONGO_INITDB_ROOT_PASSWORD=password123
MONGO_DB_NAME=srs_db
EOF
        fi
    else
        tr -d '\r' < .env > .env.tmp && mv .env.tmp .env
    fi
}

# Command: Start / Up
start_infra() {
    check_docker_daemon
    prepare_env

    # Source variables for display
    source .env

    log_info "Starting MongoDB container..."
    $DOCKER_COMPOSE up -d

    log_info "Waiting for MongoDB to be healthy..."
    local max_wait=30
    local count=0
    local healthy=false

    while [ $count -lt $max_wait ]; do
        local status
        status=$(docker inspect --format='{{json .State.Health.Status}}' srs-mongodb 2>/dev/null || echo "\"starting\"")
        if [ "$status" == "\"healthy\"" ]; then
            healthy=true
            break
        fi
        sleep 2
        count=$((count + 2))
        echo -n "."
    done
    echo ""

    if [ "$healthy" = true ]; then
        log_success "MongoDB is up and healthy!"
    else
        log_warn "MongoDB container started, but health check is still progressing."
    fi

    echo ""
    echo "=================================================="
    echo -e "${GREEN}   MongoDB Container Ready!${NC}"
    echo "=================================================="
    echo -e " Container:          ${BLUE}srs-mongodb${NC}"
    echo -e " Host:               ${BLUE}localhost${NC}"
    echo -e " Port:               ${BLUE}${MONGO_PORT:-27017}${NC}"
    echo -e " Database:           ${BLUE}${MONGO_DB_NAME:-srs_db}${NC}"
    echo -e " Username:           ${BLUE}${MONGO_INITDB_ROOT_USERNAME:-admin}${NC}"
    echo -e " Password:           ${BLUE}${MONGO_INITDB_ROOT_PASSWORD:-password123}${NC}"
    echo ""
    echo -e " Connection URI:"
    echo -e " ${YELLOW}mongodb://${MONGO_INITDB_ROOT_USERNAME:-admin}:${MONGO_INITDB_ROOT_PASSWORD:-password123}@localhost:${MONGO_PORT:-27017}/${MONGO_DB_NAME:-srs_db}?authSource=admin${NC}"
    echo "=================================================="
}

# Command: Stop / Down
stop_infra() {
    check_docker_daemon
    log_info "Stopping MongoDB container..."
    $DOCKER_COMPOSE down
    log_success "MongoDB container stopped."
}

# Command: Status
status_infra() {
    check_docker_daemon
    $DOCKER_COMPOSE ps
}

# Command: Logs
logs_infra() {
    check_docker_daemon
    $DOCKER_COMPOSE logs -f
}

# Command: Shell (mongosh inside container)
shell_infra() {
    check_docker_daemon
    prepare_env
    source .env
    log_info "Connecting to MongoDB shell (mongosh)..."
    docker exec -it srs-mongodb mongosh -u "${MONGO_INITDB_ROOT_USERNAME:-admin}" -p "${MONGO_INITDB_ROOT_PASSWORD:-password123}" --authenticationDatabase admin "${MONGO_DB_NAME:-srs_db}"
}

# Command: Clean / Reset data
clean_infra() {
    check_docker_daemon
    echo -ne "${YELLOW}Are you sure you want to stop and delete all MongoDB data? [y/N]: ${NC}"
    read -r confirm
    if [[ "$confirm" =~ ^[Yy]$ ]]; then
        log_info "Tearing down container and removing volume..."
        $DOCKER_COMPOSE down -v
        log_success "MongoDB data volume deleted."
    else
        log_info "Aborted."
    fi
}

# Help / Usage
usage() {
    echo "Usage: $0 [command]"
    echo ""
    echo "Commands:"
    echo "  start | up       Start MongoDB container (default)"
    echo "  stop | down      Stop MongoDB container"
    echo "  restart          Restart MongoDB container"
    echo "  status | ps      Check status of MongoDB container"
    echo "  logs             Follow MongoDB container logs"
    echo "  shell            Open interactive mongosh terminal inside MongoDB"
    echo "  clean            Remove container and persistent data volume"
    echo ""
}

# Dispatch command
ACTION="${1:-start}"
case "$ACTION" in
    start|up)
        start_infra
        ;;
    stop|down)
        stop_infra
        ;;
    restart)
        stop_infra
        start_infra
        ;;
    status|ps)
        status_infra
        ;;
    logs)
        logs_infra
        ;;
    shell)
        shell_infra
        ;;
    clean)
        clean_infra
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

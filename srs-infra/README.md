# SRS Infrastructure & One-Click Setup

This directory contains automated setup and Docker infrastructure scripts for **both Windows (Git Bash / WSL) and macOS**.

## 1. One-Click Requirements & Project Setup (`setup-requirements.sh`)

Automatically detects your OS (Windows or macOS) and sets up everything needed for `srs-server`:
- **Homebrew** (macOS) or **WinGet / Chocolatey** (Windows)
- **Git**
- **Node.js LTS** (`>= v18.18.0` / `v20+`) & **npm**
- **Docker Desktop** & **Docker Compose** (and starts the Docker daemon automatically)
- Creates `.env` files (`srs-server/.env` & `srs-infra/.env`), installs `npm` packages, and starts MongoDB.

### On Windows (Explorer One-Click, PowerShell, or CMD)
Use the `.bat` files on Windows (they automatically locate/install Git Bash and run the `.sh` scripts):

```powershell
cd srs-infra

# Full one-click setup (or simply double-click setup-requirements.bat in File Explorer!)
.\setup-requirements.bat

# Check installed software & environment status only
.\setup-requirements.bat check

# Install required system software only (Git, Node.js, Docker)
.\setup-requirements.bat software
```

### On macOS (Terminal)
```bash
cd srs-infra

# Full one-click setup (software + .env + npm install + start MongoDB)
./setup-requirements.sh

# Check installed software & environment status only (read-only)
./setup-requirements.sh check

# Install required system software only (Git, Node.js, Docker)
./setup-requirements.sh software
```

---

## 2. MongoDB Container Management (`docker-infra.sh`)

You can run the MongoDB helper script from inside `srs-infra`:

```bash
# Start MongoDB (auto-sets up configuration and starts the container)
./docker-infra.sh

# Or from inside srs-infra directory
cd srs-infra
./docker-infra.sh
```

## Available Commands

| Command | Description |
|---------|-------------|
| `./docker-infra.sh` or `./docker-infra.sh start` | Start MongoDB container |
| `./docker-infra.sh stop` | Stop MongoDB container |
| `./docker-infra.sh restart` | Restart MongoDB container |
| `./docker-infra.sh status` | View container status |
| `./docker-infra.sh logs` | View container logs |
| `./docker-infra.sh shell` | Open interactive `mongosh` terminal inside container |
| `./docker-infra.sh clean` | Delete container and persistent data volume |

## Connection Details

- **Container:** `srs-mongodb`
- **Host:** `localhost`
- **Port:** `27017`
- **Database:** `srs_db`
- **MongoDB URI:** `mongodb://admin:password123@localhost:27017/srs_db?authSource=admin`

Configuration can be customized in `srs-infra/.env`.

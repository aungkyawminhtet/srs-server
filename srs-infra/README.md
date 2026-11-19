# SRS MongoDB Infrastructure

This directory contains Docker infrastructure for running a single local MongoDB container for the SRS project.

## Quick Start

You can run the script from the root directory or inside `srs-infra`:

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

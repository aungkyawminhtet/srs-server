# SRS Server — Student Relationship System (Backend API)

> Production-grade RESTful API, Realtime WebSocket Server (Socket.IO), and MongoDB database service for the Student Relationship System (SRS) platform.

---

## 📑 Table of Contents
1. [Overview](#-overview)
2. [Tech Stack](#-tech-stack)
3. [Prerequisites](#-prerequisites)
4. [Step-by-Step Setup Guide](#-step-by-step-setup-guide)
5. [Environment Variables Reference (`.env`)](#-environment-variables-reference-env)
6. [Local Database Infrastructure (Docker MongoDB)](#-local-database-infrastructure-docker-mongodb)
7. [Default Seeded Accounts](#-default-seeded-accounts)
8. [API Route Endpoints Overview](#-api-route-endpoints-overview)
9. [Realtime WebSocket (Socket.IO)](#-realtime-websocket-socketio)
10. [Media & File Upload Architecture](#-media--file-upload-architecture)
11. [Available Scripts](#-available-scripts)
12. [Troubleshooting & Common Issues](#-troubleshooting--common-issues)

---

## 🌟 Overview

`srs-server` provides the core backend services for the SRS platform, handling:
- **Authentication & RBAC**: JWT access/refresh token handling, bcrypt password hashing, and role checks (`admin`, `instructor`, `student`).
- **Student & Faculty Management**: Student academic records, tutor showcase profiles, faculty course permissions, and hiring data.
- **Academic Content & Curriculum**: Course pathways, syllabus modules, weekly class timetable slots, and learning materials.
- **Assignments & Grading**: Issuing coursework, student file submissions, and instructor grading with feedback.
- **Realtime Chat**: Socket.IO-based chat communication between students, tutors, and administrators.
- **Media Uploads**: Local storage with static file serving (`/uploads`) and S3/Cloudinary readiness.

---

## 🛠 Tech Stack

- **Runtime & Language**: [Node.js](https://nodejs.org) + [TypeScript](https://www.typescriptlang.org/)
- **Web Framework**: [Express.js](https://expressjs.com/) v4
- **Database & ODM**: [MongoDB 7.0](https://www.mongodb.com/) via [Mongoose](https://mongoosejs.com/)
- **Realtime Engine**: [Socket.IO](https://socket.io/) v4
- **Authentication**: JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, and HTTP cookie parsing
- **File Uploads**: `multer` (configured for image and document uploads)
- **Security**: `helmet`, `cors` with credentials support, and input validation with `joi`

---

## 📋 Prerequisites

Ensure you have the following installed on your machine:
- **Node.js**: `v18.18.0` or higher (`v20.x` recommended)
- **Docker Desktop**: Running locally for MongoDB (or an accessible external MongoDB instance)
- **npm** or **pnpm**

---

## 🚀 Step-by-Step Setup Guide

Follow these steps to set up and start the backend service:

### Step 1: Navigate to `srs-server`
```bash
cd srs-server
```

### Step 2: Install dependencies
```bash
npm install
```

### Step 3: Start MongoDB with Docker
The repository includes an automated Docker setup inside `srs-infra`:

```bash
cd srs-infra

# Run the automated startup script
./docker-infra.sh

# Return to srs-server
cd ..
```
*(Or run `docker compose -f srs-infra/docker-compose.yml up -d`)*

> **Verify Database:** Run `cd srs-infra && ./docker-infra.sh status` to ensure `srs-mongodb` is running on port `27017`.

### Step 4: Configure environment variables
Create your local `.env` file from the provided `.env.example`:

```bash
cp .env.example .env
```

Verify the values in `.env`:
```env
PORT=4000
MONGO_DB=mongodb://admin:password123@localhost:27017/srs_db?authSource=admin
SECRET_KEY=srs_secret_key_2026_super_secure_production
REFRESH_SECRET_KEY=srs_refresh_secret_key_2026_super_secure_production
DISABLE_REDIS=true
```

### Step 5: Start the development server
```bash
npm run dev
```

> **Expected Console Output:**
> ```
> SRS Server is running on port 4000 (Socket.IO enabled)
> MongoDB connected successfully to srs_db
> Seeding database initial records...
> ✓ Tutors seeded
> ✓ Subjects seeded
> ✓ Programs seeded
> ✓ Default Admin created (admin@gmail.com / admin123)
> ✓ Default Student created (emma.thant@student.edu / student123)
> All database seeds completed successfully!
> ```

Open **[http://localhost:4000](http://localhost:4000)** in your browser to verify the health check:
```json
{
  "con": true,
  "msg": "SRS Server API is running with Full Student & Admin Portal features",
  "version": "2.0.0"
}
```

---

## ⚙️ Environment Variables Reference (`.env`)

| Variable | Required | Description | Default / Example |
| :--- | :---: | :--- | :--- |
| `PORT` | **Yes** | Port for Express & Socket.IO | `4000` |
| `MONGO_DB` | **Yes** | MongoDB connection URI | `mongodb://admin:password123@localhost:27017/srs_db?authSource=admin` |
| `SECRET_KEY` | **Yes** | Secret used to sign JWT Access Tokens | `srs_secret_key_2026_super_secure_production` |
| `REFRESH_SECRET_KEY` | **Yes** | Secret used to sign JWT Refresh Tokens | `srs_refresh_secret_key_2026_super_secure_production` |
| `DISABLE_REDIS` | No | Set to `true` to run without a Redis server | `true` |

---

## 🐳 Local Database Infrastructure (Docker MongoDB)

Located inside `srs-server/srs-infra/`, the infrastructure setup provides:
- **Image**: Official `mongo:7.0` container named `srs-mongodb`.
- **Persistent Volume**: `srs_mongo_data` ensures your data survives container restarts.
- **Auto-Initialization**: `init-mongo.js` automatically creates user `admin` with password `password123` on `srs_db`.

### CLI Management Commands:
```bash
cd srs-infra

./docker-infra.sh start    # Start MongoDB container
./docker-infra.sh stop     # Stop MongoDB container
./docker-infra.sh restart  # Restart MongoDB container
./docker-infra.sh status   # Check health & status
./docker-infra.sh logs     # View live container logs
./docker-infra.sh shell    # Open interactive mongosh inside container
./docker-infra.sh clean    # Wipe container and database volume
```

---

## 👤 Default Seeded Accounts

The database is automatically seeded on the first startup with pre-configured accounts:

| Role | Email | Password | Access / Scope |
| :--- | :--- | :--- | :--- |
| **Administrator** | `admin@gmail.com` | `admin123` | Institutional Admin Portal (`/admin`) |
| **Student** | `emma.thant@student.edu` | `student123` | Student Learning Portal (`/dashboard`) |
| **Course Instructor** | `lin.chen@funandlearn.edu` | `teach2026!` | Faculty Command Center (`/instructor`) |

---

## 📡 API Route Endpoints Overview

All endpoints are prefixed with `/api/v1`:

| Route Prefix | Controller / Purpose | Key Operations |
| :--- | :--- | :--- |
| `/api/v1/auth` | User Authentication | `POST /login`, `POST /register`, `GET /me`, `POST /logout` |
| `/api/v1/upload` | File & Media Storage | `POST /image`, `POST /file` (saved to `/uploads`) |
| `/api/v1/users` | User Administration | `GET /`, `POST /`, `PUT /:id`, `DELETE /:id` |
| `/api/v1/students` | Student Profiles & Roster | `GET /`, `GET /:id`, `POST /`, `PUT /:id` |
| `/api/v1/tutors` | Public Tutors & Faculty | `GET /`, `GET /:id`, `POST /`, `PUT /:id`, `DELETE /:id` |
| `/api/v1/programs` | Curriculum Pathways & Courses | `GET /`, `GET /:id`, `POST /`, `PUT /:id`, `DELETE /:id` |
| `/api/v1/subjects` | Subject Tracks | `GET /`, `GET /:id` |
| `/api/v1/enrollments` | Student Course Enrollments | `GET /my-courses`, `POST /enroll` |
| `/api/v1/assignments` | Coursework & Submissions | `GET /my-assignments`, `POST /submit`, `PUT /grade` |
| `/api/v1/schedules` | Weekly Room Timetables | `GET /weekly`, `POST /block` |
| `/api/v1/library` | Study Materials & Resources | `GET /`, `GET /:id` |

---

## 💬 Realtime WebSocket (Socket.IO)

- The Socket.IO server is mounted on HTTP port `4000`.
- Supports bidirectional communication:
  - `join_room`: Joins a student-advisor chat room.
  - `send_message`: Emits messages to participants with timestamps and delivery acknowledgment.
  - `receive_message`: Delivers incoming realtime messages to connected clients.
- Configured with CORS to allow connections from `http://localhost:3000`.

---

## 📁 Media & File Upload Architecture

- **Upload Endpoint**: `POST /api/v1/upload` accepts `multipart/form-data`.
- **Destination**: Saved to `srs-server/uploads/` on the local filesystem.
- **Static Access**: Served statically by Express at:
  ```
  http://localhost:4000/uploads/<filename>
  ```
- **Cloud S3 / Cloudinary Readiness**: The upload service is designed with modular storage handlers, enabling seamless transition to AWS S3 or Cloudinary by updating storage configuration.

---

## ⚡ Available Scripts

In the `srs-server` directory, you can run:

```bash
# Start development server with auto-reload (nodemon + ts-node)
npm run dev

# Compile TypeScript into JavaScript (dist/)
npm run build

# Start production server from compiled dist/
npm run start
```

---

## ❓ Troubleshooting & Common Issues

#### 1. Port 4000 is already in use (`EADDRINUSE`)
If port 4000 is occupied by a lingering process, free it with:
```bash
kill -9 $(lsof -t -i:4000)
```

#### 2. MongoDB connection refused (`ECONNREFUSED 127.0.0.1:27017`)
- Ensure Docker Desktop is running.
- Start the container:
  ```bash
  cd srs-infra && ./docker-infra.sh start
  ```
- Verify container health: `docker ps` should show `srs-mongodb` as `(healthy)`.

#### 3. CORS errors when connecting from `srs-web`
- Confirm `srs-server` is running on port `4000`.
- Verify `cors({ origin: true, credentials: true })` in `src/index.ts`.
- In `srs-web/.env.local`, ensure `NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1`.

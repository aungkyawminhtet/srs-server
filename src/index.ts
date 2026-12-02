require("dotenv").config();
import express, { Request, Response, NextFunction } from "express";
import http from "http";
import path from "path";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { DbConnect } from "./utils/dbConnect";
import { seedDatabase } from "./utils/seeder";
import { initSocket } from "./socket";

import authRoutes from "./routes/authRoute";
import userRoutes from "./routes/userRoutes";
import programRoutes from "./routes/programRoutes";
import subjectRoutes from "./routes/subjectRoutes";
import tutorRoutes from "./routes/tutorRoutes";
import enrollmentRoutes from "./routes/enrollmentRoutes";
import scheduleRoutes from "./routes/scheduleRoutes";
import assignmentRoutes from "./routes/assignmentRoutes";
import libraryRoutes from "./routes/libraryRoutes";
import studentRoutes from "./routes/studentRoutes";
import uploadRoutes from "./routes/uploadRoutes";
import consultationRoutes from "./routes/consultationRoutes";
import activityRoutes from "./routes/activityRoutes";
import platformRoutes from "./routes/platformRoutes";
import chatRoutes from "./routes/chatRoutes";

const app = express();

// Increase JSON limit to support bank receipt slip uploads
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));
app.use(cors({ origin: true, credentials: true }));
app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(cookieParser());

// Connect Database and auto-seed defaults
DbConnect().then(() => {
  seedDatabase();
});

// Base health check
app.get("/", (req: Request, res: Response) => {
  res.json({
    con: true,
    msg: "SRS Server API is running with Full Student & Admin Portal features",
    version: "2.0.0",
  });
});

// Serve uploaded files statically with browser caching
const uploadsDirectory = path.resolve(__dirname, "../uploads");
app.use("/uploads", express.static(uploadsDirectory, { maxAge: "7d", etag: true }));

// API Routes
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/upload", uploadRoutes);
app.use("/api/v1/users", userRoutes);
app.use("/api/v1/programs", programRoutes);
app.use("/api/v1/subjects", subjectRoutes);
app.use("/api/v1/tutors", tutorRoutes);
app.use("/api/v1/enrollments", enrollmentRoutes);
app.use("/api/v1/schedules", scheduleRoutes);
app.use("/api/v1/assignments", assignmentRoutes);
app.use("/api/v1/library", libraryRoutes);
app.use("/api/v1/students", studentRoutes);
app.use("/api/v1/consultations", consultationRoutes);
app.use("/api/v1/activities", activityRoutes);
app.use("/api/v1/platform", platformRoutes);
app.use("/api/v1/chat", chatRoutes);

// Central Error Handler
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
  const status = err.status || 500;
  res.status(status).json({
    con: false,
    msg: err.message || "Internal Server Error",
  });
});

const PORT = process.env.PORT || 4000;
const httpServer = http.createServer(app);
initSocket(httpServer);

const server = httpServer.listen(PORT, () => {
  console.log(`SRS Server is running on port ${PORT} (Socket.IO enabled)`);
});

server.on("error", (err: any) => {
  if (err.code === "EADDRINUSE") {
    console.error(`\n❌ Error: Port ${PORT} is already in use by another process.`);
    console.error(`To free port ${PORT}, run in your terminal:`);
    console.error(`  kill -9 $(lsof -t -i:${PORT})\n`);
  } else {
    console.error("Server error:", err);
  }
});

export default app;

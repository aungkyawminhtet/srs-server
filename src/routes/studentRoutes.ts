import express from "express";
const router = express.Router();
import {
  getStudents,
  getStudentById,
  createStudent,
  updateStudent,
  deleteStudent,
  exportStudents,
} from "../controllers/studentController";
const { validateToken, hasAnyRole } = require("../utils/validator");

// Read endpoints (Admin & Instructors can inspect enrolled students)
router.get("/", [validateToken, hasAnyRole(["admin", "owner", "instructor"])], getStudents);
router.get("/export", [validateToken, hasAnyRole(["admin", "owner"])], exportStudents);
router.get("/:id", [validateToken, hasAnyRole(["admin", "owner", "instructor"])], getStudentById);

// Write CRUD endpoints (Admin & Owner only)
router.post("/", [validateToken, hasAnyRole(["admin", "owner"])], createStudent);
router.put("/:id", [validateToken, hasAnyRole(["admin", "owner"])], updateStudent);
router.delete("/:id", [validateToken, hasAnyRole(["admin", "owner"])], deleteStudent);

export default router;

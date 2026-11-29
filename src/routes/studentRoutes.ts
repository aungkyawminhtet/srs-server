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

// Read endpoints (Admin, Coordinator, Finance Manager & Instructors can inspect students)
router.get("/", [validateToken, hasAnyRole(["admin", "owner", "coordinator", "finance_manager", "instructor"])], getStudents);
router.get("/export", [validateToken, hasAnyRole(["admin", "owner", "coordinator", "finance_manager"])], exportStudents);
router.get("/:id", [validateToken, hasAnyRole(["admin", "owner", "coordinator", "finance_manager", "instructor"])], getStudentById);

// Write CRUD endpoints (Admin & Academic Coordinator)
router.post("/", [validateToken, hasAnyRole(["admin", "owner", "coordinator"])], createStudent);
router.put("/:id", [validateToken, hasAnyRole(["admin", "owner", "coordinator"])], updateStudent);
router.delete("/:id", [validateToken, hasAnyRole(["admin", "owner", "coordinator"])], deleteStudent);

export default router;

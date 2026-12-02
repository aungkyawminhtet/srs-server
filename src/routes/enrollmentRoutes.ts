import express from "express";
const router = express.Router();
import {
  getEnrollments,
  getMyEnrollments,
  getEnrollmentById,
  createEnrollment,
  updateEnrollmentStatus,
  deleteEnrollment,
} from "../controllers/enrollmentController";
const { validateToken, hasAnyRole } = require("../utils/validator");

const ENROLLMENT_READERS = [
  "admin",
  "owner",
  "finance_manager",
  "coordinator",
  "content_manager",
  "instructor",
  "tutor",
];

router.get("/", [validateToken, hasAnyRole(ENROLLMENT_READERS)], getEnrollments);
router.get("/my", validateToken, getMyEnrollments);
router.get("/:id", [validateToken, hasAnyRole(ENROLLMENT_READERS)], getEnrollmentById);
router.post("/", validateToken, createEnrollment);
router.patch("/:id/status", [validateToken, hasAnyRole(["admin", "owner", "finance_manager"])], updateEnrollmentStatus);
router.delete("/:id", [validateToken, hasAnyRole(["admin", "owner", "finance_manager"])], deleteEnrollment);

export default router;

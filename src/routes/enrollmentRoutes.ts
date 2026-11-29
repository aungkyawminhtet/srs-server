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

router.get("/", getEnrollments);
router.get("/my", validateToken, getMyEnrollments);
router.get("/:id", getEnrollmentById);
router.post("/", validateToken, createEnrollment);
router.patch("/:id/status", [validateToken, hasAnyRole(["admin", "owner", "finance_manager"])], updateEnrollmentStatus);
router.delete("/:id", [validateToken, hasAnyRole(["admin", "owner", "finance_manager"])], deleteEnrollment);

export default router;

import express from "express";
const router = express.Router();
import {
  getEnrollments,
  createEnrollment,
  updateEnrollmentStatus,
} from "../controllers/enrollmentController";

router.get("/", getEnrollments);
router.post("/", createEnrollment);
router.patch("/:id/status", updateEnrollmentStatus);

export default router;

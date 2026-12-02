import express from "express";
const router = express.Router();
import {
  getTutors,
  getTutorById,
  getMyTutorProfile,
  updateMyTutorProfile,
  createTutor,
  updateTutor,
  deleteTutor,
} from "../controllers/tutorController";
const { validateToken, hasAnyRole } = require("../utils/validator");

// Instructor self-profile endpoints (must be before /:id)
router.get(
  "/me",
  [validateToken, hasAnyRole(["instructor", "tutor", "admin", "owner", "coordinator"])],
  getMyTutorProfile
);
router.put(
  "/me",
  [validateToken, hasAnyRole(["instructor", "tutor", "admin", "owner", "coordinator"])],
  updateMyTutorProfile
);

// Public endpoints
router.get("/", getTutors);
router.get("/:id", getTutorById);

// Admin & Academic Coordinator endpoints
router.post("/", [validateToken, hasAnyRole(["admin", "owner", "coordinator"])], createTutor);
router.put("/:id", [validateToken, hasAnyRole(["admin", "owner", "coordinator"])], updateTutor);
router.delete("/:id", [validateToken, hasAnyRole(["admin", "owner", "coordinator"])], deleteTutor);

export default router;

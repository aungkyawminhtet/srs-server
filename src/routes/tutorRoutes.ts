import express from "express";
const router = express.Router();
import {
  getTutors,
  getTutorById,
  createTutor,
  updateTutor,
  deleteTutor,
} from "../controllers/tutorController";
const { validateToken, hasAnyRole } = require("../utils/validator");

// Public endpoints
router.get("/", getTutors);
router.get("/:id", getTutorById);

// Admin-only endpoints
router.post("/", [validateToken, hasAnyRole(["admin", "owner"])], createTutor);
router.put("/:id", [validateToken, hasAnyRole(["admin", "owner"])], updateTutor);
router.delete("/:id", [validateToken, hasAnyRole(["admin", "owner"])], deleteTutor);

export default router;

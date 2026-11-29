import express from "express";
const router = express.Router();
import {
  getSubjects,
  getSubjectById,
  createSubject,
  updateSubject,
  deleteSubject,
} from "../controllers/subjectController";
const { validateToken, hasAnyRole } = require("../utils/validator");

// Public reading of subjects
router.get("/", getSubjects);
router.get("/:id", getSubjectById);

// Admin & Content Manager subject management
router.post("/", [validateToken, hasAnyRole(["admin", "owner", "content_manager"])], createSubject);
router.put("/:id", [validateToken, hasAnyRole(["admin", "owner", "content_manager"])], updateSubject);
router.delete("/:id", [validateToken, hasAnyRole(["admin", "owner", "content_manager"])], deleteSubject);

export default router;

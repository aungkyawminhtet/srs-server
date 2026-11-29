import express from "express";
const router = express.Router();
import {
  getPrograms,
  getProgramBySlug,
  createProgram,
  updateProgram,
  deleteProgram,
} from "../controllers/programController";
const { validateToken, hasAnyRole } = require("../utils/validator");

// Public reading of programs / course catalog
router.get("/", getPrograms);
router.get("/:slug", getProgramBySlug);

// Admin, Content Manager & Instructor program authoring & management
router.post("/", [validateToken, hasAnyRole(["admin", "owner", "content_manager"])], createProgram);
router.put("/:id", [validateToken, hasAnyRole(["admin", "owner", "content_manager", "instructor", "tutor"])], updateProgram);
router.delete("/:id", [validateToken, hasAnyRole(["admin", "owner", "content_manager"])], deleteProgram);

export default router;

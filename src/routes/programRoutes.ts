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

// Admin-only program authoring & management
router.post("/", [validateToken, hasAnyRole(["admin", "owner"])], createProgram);
router.put("/:id", [validateToken, hasAnyRole(["admin", "owner"])], updateProgram);
router.delete("/:id", [validateToken, hasAnyRole(["admin", "owner"])], deleteProgram);

export default router;

import express from "express";
const router = express.Router();
import {
  getAssignments,
  submitAssignment,
  createAssignment,
} from "../controllers/assignmentController";

router.get("/", getAssignments);
router.post("/:id/submit", submitAssignment);
router.post("/", createAssignment);

export default router;

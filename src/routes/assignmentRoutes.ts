import express from "express";
const router = express.Router();
import {
  getAssignments,
  getAssignmentById,
  createAssignment,
  updateAssignment,
  deleteAssignment,
  submitAssignment,
  gradeSubmission,
} from "../controllers/assignmentController";
import { attachUserIfPresent } from "../utils/validator";

router.get("/", attachUserIfPresent, getAssignments);
router.get("/my", attachUserIfPresent, getAssignments);
router.get("/:id", getAssignmentById);
router.post("/", createAssignment);
router.put("/:id", updateAssignment);
router.delete("/:id", deleteAssignment);
router.post("/:id/submit", attachUserIfPresent, submitAssignment);
router.patch("/:id/submissions/:submissionId/grade", gradeSubmission);

export default router;

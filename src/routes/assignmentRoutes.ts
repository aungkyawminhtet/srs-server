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
import {
  attachUserIfPresent,
  validateToken,
  hasAnyRole,
} from "../utils/validator";

const ASSIGNMENT_WRITERS = [
  "admin",
  "owner",
  "coordinator",
  "instructor",
  "tutor",
];

router.get("/", attachUserIfPresent, getAssignments);
router.get("/my", attachUserIfPresent, getAssignments);
router.get("/:id", attachUserIfPresent, getAssignmentById);
router.post("/", [validateToken, hasAnyRole(ASSIGNMENT_WRITERS)], createAssignment);
router.put("/:id", [validateToken, hasAnyRole(ASSIGNMENT_WRITERS)], updateAssignment);
router.delete("/:id", [validateToken, hasAnyRole(ASSIGNMENT_WRITERS)], deleteAssignment);
router.post("/:id/submit", validateToken, submitAssignment);
router.patch(
  "/:id/submissions/:submissionId/grade",
  [validateToken, hasAnyRole(ASSIGNMENT_WRITERS)],
  gradeSubmission
);

export default router;

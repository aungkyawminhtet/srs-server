import express from "express";
const router = express.Router();
import {
  getAssignments,
  getAssignmentById,
  createAssignment,
  updateAssignment,
  deleteAssignment,
  submitAssignment,
} from "../controllers/assignmentController";

router.get("/", getAssignments);
router.get("/my", getAssignments);
router.get("/:id", getAssignmentById);
router.post("/", createAssignment);
router.put("/:id", updateAssignment);
router.delete("/:id", deleteAssignment);
router.post("/:id/submit", submitAssignment);

export default router;

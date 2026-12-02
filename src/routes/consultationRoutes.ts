import express from "express";
const router = express.Router();
import {
  createConsultation,
  getConsultations,
  updateConsultation,
  markAllConsultationsRead,
  deleteConsultation,
} from "../controllers/consultationController";
const { validateToken, hasAnyRole } = require("../utils/validator");

// Public submission from /consultation page
router.post("/", createConsultation);

// Admin & Academic Coordinator management endpoints
router.get(
  "/",
  [validateToken, hasAnyRole(["admin", "owner", "coordinator"])],
  getConsultations
);
router.patch(
  "/mark-read",
  [validateToken, hasAnyRole(["admin", "owner", "coordinator"])],
  markAllConsultationsRead
);
router.patch(
  "/:id",
  [validateToken, hasAnyRole(["admin", "owner", "coordinator"])],
  updateConsultation
);
router.delete(
  "/:id",
  [validateToken, hasAnyRole(["admin", "owner", "coordinator"])],
  deleteConsultation
);

export default router;

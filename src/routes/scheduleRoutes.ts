import express from "express";
const router = express.Router();
import {
  getSchedules,
  createSchedule,
  updateSchedule,
  deleteSchedule,
} from "../controllers/scheduleController";
import {
  attachUserIfPresent,
  validateToken,
  hasAnyRole,
} from "../utils/validator";

const SCHEDULE_WRITERS = [
  "admin",
  "owner",
  "coordinator",
  "instructor",
  "tutor",
];

router.get("/", attachUserIfPresent, getSchedules);
router.post("/", [validateToken, hasAnyRole(SCHEDULE_WRITERS)], createSchedule);
router.put("/:id", [validateToken, hasAnyRole(SCHEDULE_WRITERS)], updateSchedule);
router.delete("/:id", [validateToken, hasAnyRole(SCHEDULE_WRITERS)], deleteSchedule);

export default router;

import express from "express";
const router = express.Router();
import {
  getSchedules,
  createSchedule,
  updateSchedule,
  deleteSchedule,
} from "../controllers/scheduleController";
import { attachUserIfPresent } from "../utils/validator";

router.get("/", attachUserIfPresent, getSchedules);
router.post("/", createSchedule);
router.put("/:id", updateSchedule);
router.delete("/:id", deleteSchedule);

export default router;

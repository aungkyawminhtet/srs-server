import express from "express";
import { getActivities } from "../controllers/activityController";
import { validateToken, hasAnyRole } from "../utils/validator";

const router = express.Router();

router.get("/", validateToken, hasAnyRole(["admin", "owner"]), getActivities);

export default router;

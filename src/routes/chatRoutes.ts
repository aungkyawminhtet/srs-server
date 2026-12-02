import express from "express";
const router = express.Router();
import {
  getMessageNotifications,
  markMessageNotificationRead,
  markAllMessageNotificationsRead,
} from "../controllers/chatController";
const { validateToken } = require("../utils/validator");

router.get("/notifications", [validateToken], getMessageNotifications);
router.patch("/notifications/read-all", [validateToken], markAllMessageNotificationsRead);
router.patch("/notifications/:id/read", [validateToken], markMessageNotificationRead);

export default router;

import { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";
import ChatMessage from "../models/chatMessage";
const { fMs } = require("../utils/helper");

const escapeRegex = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const getUserEmail = (req: Request): string => {
  const user = (req as any).user;
  return String(user?.email || "").toLowerCase().trim();
};

export const getMessageNotifications = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const email = getUserEmail(req);
    if (!email) {
      return fMs(res, "Message notifications retrieved", []);
    }

    const emailRegex = new RegExp(escapeRegex(email), "i");
    const messages = await ChatMessage.find({
      roomId: emailRegex,
      senderEmail: { $ne: email },
      readBy: { $ne: email },
    })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    return fMs(res, "Message notifications retrieved", messages);
  } catch (err) {
    next(err);
  }
};

export const markMessageNotificationRead = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const email = getUserEmail(req);
    const { id } = req.params;
    if (!email) {
      const err: any = new Error("Unauthorized");
      err.status = 401;
      return next(err);
    }
    if (!mongoose.Types.ObjectId.isValid(id)) {
      const err: any = new Error("Invalid message ID");
      err.status = 400;
      return next(err);
    }

    await ChatMessage.findByIdAndUpdate(id, {
      $addToSet: { readBy: email },
    });

    return fMs(res, "Message notification completed", { id });
  } catch (err) {
    next(err);
  }
};

export const markAllMessageNotificationsRead = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const email = getUserEmail(req);
    if (!email) {
      const err: any = new Error("Unauthorized");
      err.status = 401;
      return next(err);
    }

    const emailRegex = new RegExp(escapeRegex(email), "i");
    await ChatMessage.updateMany(
      {
        roomId: emailRegex,
        senderEmail: { $ne: email },
        readBy: { $ne: email },
      },
      {
        $addToSet: { readBy: email },
      }
    );

    return fMs(res, "All message notifications marked complete", { ok: true });
  } catch (err) {
    next(err);
  }
};

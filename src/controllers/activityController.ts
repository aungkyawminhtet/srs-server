import { Request, Response, NextFunction } from "express";
const { fMs } = require("../utils/helper");
import ActivityLog from "../models/activityLog";

export const getActivities = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { category, result, limit } = req.query;
    const filter: Record<string, any> = {};

    if (category && category !== "all") {
      filter.category = String(category);
    }
    if (result && result !== "all") {
      filter.result = String(result);
    }

    const maxItems = Math.min(Math.max(Number(limit) || 200, 1), 500);
    const items = await ActivityLog.find(filter)
      .sort({ createdAt: -1 })
      .limit(maxItems)
      .select("-__v")
      .lean();

    return fMs(res, "Activity logs retrieved successfully", items);
  } catch (err) {
    next(err);
  }
};

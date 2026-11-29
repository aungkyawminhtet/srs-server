import { Request, Response, NextFunction } from "express";
const { fMs } = require("../utils/helper");
import Schedule from "../models/schedule";

export const getSchedules = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const schedules = await Schedule.find().sort({ dayIndex: 1, startTime: 1 });
    return fMs(res, "Weekly schedule timetable retrieved", schedules);
  } catch (err) {
    next(err);
  }
};

export const createSchedule = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const newSchedule = await new Schedule(req.body).save();
    return fMs(res, "Schedule block created", newSchedule, 201);
  } catch (err) {
    next(err);
  }
};

export const updateSchedule = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const updated = await Schedule.findByIdAndUpdate(req.params.id, req.body, { new: true });
    return fMs(res, "Schedule block updated", updated);
  } catch (err) {
    next(err);
  }
};

export const deleteSchedule = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const deleted = await Schedule.findByIdAndDelete(req.params.id);
    return fMs(res, "Schedule block deleted", deleted);
  } catch (err) {
    next(err);
  }
};

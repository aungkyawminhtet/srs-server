import { Request, Response, NextFunction } from "express";
import { logActivity } from "../utils/activityLogger";
import mongoose from "mongoose";
const { fMs } = require("../utils/helper");
import Schedule from "../models/schedule";
import Enrollment from "../models/enrollment";
import Program from "../models/program";
import Tutor from "../models/tutor";

const DAY_LABELS: Record<number, string> = {
  1: "Mon",
  2: "Tue",
  3: "Wed",
  4: "Thu",
  5: "Fri",
  6: "Sat",
  7: "Sun",
};

const parseTimeToHours = (timeStr: string, fallback: number): number => {
  if (!timeStr) return fallback;
  const cleaned = String(timeStr).trim().replace(".", ":");
  const parts = cleaned.split(":");
  const h = parseInt(parts[0], 10);
  const m = parseInt(parts[1] || "0", 10);
  if (Number.isNaN(h)) return fallback;
  return h + (Number.isNaN(m) ? 0 : m / 60);
};

const normalizeSchedulePayload = async (body: Record<string, any>) => {
  const dayIndex = Math.min(7, Math.max(1, Number(body.dayIndex) || 1));
  const startTime = String(body.startTime || "10:00").trim();
  const endTime = String(body.endTime || "11:30").trim();
  const startHour =
    body.startHour !== undefined && !Number.isNaN(Number(body.startHour))
      ? Number(body.startHour)
      : Number(parseTimeToHours(startTime, 10).toFixed(2));
  const endHour = parseTimeToHours(endTime, startHour + 1.5);
  const computedDuration = Math.max(0.5, Number((endHour - startHour).toFixed(2)));
  const durationHours =
    body.durationHours !== undefined && !Number.isNaN(Number(body.durationHours))
      ? Number(body.durationHours)
      : computedDuration;

  let courseTitle = String(body.courseTitle || "").trim();
  let programId =
    body.programId && mongoose.Types.ObjectId.isValid(String(body.programId))
      ? new mongoose.Types.ObjectId(String(body.programId))
      : null;

  if (programId && !courseTitle) {
    const prog = await Program.findById(programId).select("title");
    if (prog?.title) courseTitle = prog.title;
  }

  let tutorName = String(body.tutorName || "").trim();
  let tutorId =
    body.tutorId && mongoose.Types.ObjectId.isValid(String(body.tutorId))
      ? new mongoose.Types.ObjectId(String(body.tutorId))
      : null;

  if (tutorId && !tutorName) {
    const tutor = await Tutor.findById(tutorId).select("name");
    if (tutor?.name) tutorName = tutor.name;
  }

  return {
    ...body,
    courseCode: String(body.courseCode || "COURSE").trim().toUpperCase(),
    courseTitle: courseTitle || "Scheduled Class",
    dayIndex,
    dayLabel: body.dayLabel || DAY_LABELS[dayIndex] || "Mon",
    startTime,
    endTime,
    startHour,
    durationHours,
    section: String(body.section || "SEC-1").trim(),
    teachingType: ["LECT", "LAB", "TUTORIAL"].includes(body.teachingType)
      ? body.teachingType
      : "LECT",
    buildingRoom: String(body.buildingRoom || "Online Classroom").trim(),
    tutorName: tutorName || "Academic Mentor",
    tutorId,
    programId,
    status: ["scheduled", "completed", "cancelled"].includes(body.status)
      ? body.status
      : "scheduled",
  };
};

export const getSchedules = async (req: any, res: Response, next: NextFunction) => {
  try {
    const { programId, tutorId, all } = req.query;
    const query: any = {};

    if (programId && mongoose.Types.ObjectId.isValid(String(programId))) {
      query.programId = new mongoose.Types.ObjectId(String(programId));
    }
    if (tutorId && mongoose.Types.ObjectId.isValid(String(tutorId))) {
      query.tutorId = new mongoose.Types.ObjectId(String(tutorId));
    }

    // Strict student scoping: new students with 0 enrollments see 0 schedule blocks
    const userRole = String(req.user?.role || "").toLowerCase();
    if (all !== "true" && userRole === "student") {
      const orStudent: any[] = [];
      if (req.user?._id && mongoose.Types.ObjectId.isValid(String(req.user._id))) {
        orStudent.push({ studentId: req.user._id });
      }
      if (req.user?.email) {
        orStudent.push({ studentEmail: String(req.user.email).toLowerCase().trim() });
      }

      const enrollments =
        orStudent.length > 0
          ? await Enrollment.find({
              $or: orStudent,
              status: { $ne: "rejected" },
            }).select("programId programTitle")
          : [];

      if (enrollments.length === 0) {
        return fMs(res, "Weekly schedule timetable retrieved", []);
      }

      const enrolledProgIds = enrollments
        .map((e) => e.programId)
        .filter((id) => id && mongoose.Types.ObjectId.isValid(String(id)));
      const enrolledTitles = enrollments
        .map((e) => String(e.programTitle || "").trim())
        .filter(Boolean);

      const matchConditions: any[] = [];
      if (enrolledProgIds.length > 0) {
        matchConditions.push({ programId: { $in: enrolledProgIds } });
      }
      if (enrolledTitles.length > 0) {
        matchConditions.push({ courseTitle: { $in: enrolledTitles } });
      }

      if (matchConditions.length === 0) {
        return fMs(res, "Weekly schedule timetable retrieved", []);
      }

      query.$and = [...(query.$and || []), { $or: matchConditions }];
    }

    const schedules = await Schedule.find(query).sort({ dayIndex: 1, startHour: 1 }).lean();
    return fMs(res, "Weekly schedule timetable retrieved", schedules);
  } catch (err) {
    next(err);
  }
};

export const createSchedule = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const payload = await normalizeSchedulePayload(req.body);
    const newSchedule = await new Schedule(payload).save();

    await logActivity({
      req,
      event: "Schedule created",
      record: `${newSchedule.courseTitle} · ${newSchedule.dayLabel || newSchedule.dayOfWeek || ""}`,
      category: "Schedule",
      result: "Created",
      details: `Scheduled ${newSchedule.courseTitle} (${newSchedule.startTime}–${newSchedule.endTime}) with ${newSchedule.tutorName}.`,
    });

    return fMs(res, "Schedule block created", newSchedule, 201);
  } catch (err) {
    next(err);
  }
};

export const updateSchedule = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const existing = await Schedule.findById(req.params.id);
    if (!existing) {
      const notFoundErr: any = new Error("Schedule block not found");
      notFoundErr.status = 404;
      return next(notFoundErr);
    }
    const payload = await normalizeSchedulePayload({
      ...existing.toObject(),
      ...req.body,
    });
    const updated = await Schedule.findByIdAndUpdate(req.params.id, payload, { new: true });

    if (updated) {
      await logActivity({
        req,
        event: "Schedule updated",
        record: `${updated.courseTitle} · ${updated.dayLabel || updated.dayOfWeek || ""}`,
        category: "Schedule",
        result: "Updated",
        details: `Updated schedule ${updated.courseTitle} (${updated.startTime}–${updated.endTime}, status: ${updated.status}).`,
      });
    }

    return fMs(res, "Schedule block updated", updated);
  } catch (err) {
    next(err);
  }
};

export const deleteSchedule = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const deleted = await Schedule.findByIdAndDelete(req.params.id);
    if (!deleted) {
      const notFoundErr: any = new Error("Schedule block not found");
      notFoundErr.status = 404;
      return next(notFoundErr);
    }
    await logActivity({
      req,
      event: "Schedule deleted",
      record: `${deleted.courseTitle} · ${deleted.dayLabel || deleted.dayOfWeek || ""}`,
      category: "Schedule",
      result: "Deleted",
      details: `Removed schedule block for ${deleted.courseTitle}.`,
    });

    return fMs(res, "Schedule block deleted", deleted);
  } catch (err) {
    next(err);
  }
};

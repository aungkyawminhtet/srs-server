import { Request, Response, NextFunction } from "express";
const { fMs } = require("../utils/helper");
import Schedule from "../models/schedule";

export const getSchedules = async (req: Request, res: Response, next: NextFunction) => {
  try {
    let schedules = await Schedule.find().sort({ dayIndex: 1, startTime: 1 });

    // Seed default schedule matching reference image if empty
    if (schedules.length === 0) {
      const defaultSchedules = [
        {
          courseCode: "1501206",
          courseTitle: "Computer Programming Fundamentals",
          dayIndex: 1,
          dayLabel: "Mo 16 Nov",
          startTime: "08:00",
          endTime: "10:00",
          startHour: 8,
          durationHours: 2,
          section: "3",
          teachingType: "LECT",
          buildingRoom: "E3 B 101",
          tutorName: "Lin Chen",
        },
        {
          courseCode: "1305215",
          courseTitle: "Discrete Mathematics & Logic",
          dayIndex: 1,
          dayLabel: "Mo 16 Nov",
          startTime: "10:00",
          endTime: "12:00",
          startHour: 10,
          durationHours: 2,
          section: "1",
          teachingType: "LECT",
          buildingRoom: "C1 314",
          tutorName: "Dr. Maya Patel",
        },
        {
          courseCode: "1305215",
          courseTitle: "Discrete Mathematics & Logic",
          dayIndex: 1,
          dayLabel: "Mo 16 Nov",
          startTime: "13:00",
          endTime: "15:00",
          startHour: 13,
          durationHours: 2,
          section: "LAB-1",
          teachingType: "LAB",
          buildingRoom: "S1 201",
          tutorName: "Dr. Maya Patel",
        },
        {
          courseCode: "1501206",
          courseTitle: "Computer Programming Lab",
          dayIndex: 2,
          dayLabel: "Tu 17 Nov",
          startTime: "10:00",
          endTime: "12:00",
          startHour: 10,
          durationHours: 2,
          section: "LAB-3",
          teachingType: "LAB",
          buildingRoom: "S1 401",
          tutorName: "Lin Chen",
        },
        {
          courseCode: "1305217",
          courseTitle: "Data Structures & Algorithms",
          dayIndex: 2,
          dayLabel: "Tu 17 Nov",
          startTime: "13:00",
          endTime: "16:00",
          startHour: 13,
          durationHours: 3,
          section: "LECT-1",
          teachingType: "LECT",
          buildingRoom: "C1 314",
          tutorName: "Sarah Jenkins",
        },
        {
          courseCode: "12031001",
          courseTitle: "General Physics for Computing",
          dayIndex: 3,
          dayLabel: "We 18 Nov",
          startTime: "13:00",
          endTime: "15:00",
          startHour: 13,
          durationHours: 2,
          section: "LECT-3",
          teachingType: "LECT",
          buildingRoom: "C5 302",
          tutorName: "Dr. David Kim",
        },
        {
          courseCode: "1501208",
          courseTitle: "Database Systems Architecture",
          dayIndex: 4,
          dayLabel: "Th 19 Nov",
          startTime: "08:00",
          endTime: "10:00",
          startHour: 8,
          durationHours: 2,
          section: "LECT-4",
          teachingType: "LECT",
          buildingRoom: "C1 312",
          tutorName: "Lin Chen",
        },
        {
          courseCode: "1501208",
          courseTitle: "Database Systems",
          dayIndex: 4,
          dayLabel: "Th 19 Nov",
          startTime: "10:00",
          endTime: "11:50",
          startHour: 10,
          durationHours: 1.83,
          section: "4",
          teachingType: "LAB",
          buildingRoom: "S1 202",
          tutorName: "Lin Chen",
        },
      ];

      await Schedule.insertMany(defaultSchedules);
      schedules = await Schedule.find().sort({ dayIndex: 1, startTime: 1 });
    }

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

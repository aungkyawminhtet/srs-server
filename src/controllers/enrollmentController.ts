import { Request, Response, NextFunction } from "express";
const { fMs } = require("../utils/helper");
import Enrollment from "../models/enrollment";
import Program from "../models/program";
import User from "../models/user";

export const getEnrollments = async (req: any, res: Response, next: NextFunction) => {
  try {
    const { studentId, status } = req.query;
    const query: any = {};

    if (studentId) {
      query.studentId = studentId;
    }
    if (status && status !== "all") {
      query.status = status;
    }

    const enrollments = await Enrollment.find(query).sort({ createdAt: -1 });
    return fMs(res, "Enrollments retrieved successfully", enrollments);
  } catch (err) {
    next(err);
  }
};

export const createEnrollment = async (req: any, res: Response, next: NextFunction) => {
  try {
    const {
      studentId,
      studentName,
      studentEmail,
      programId,
      programTitle,
      amount,
      paymentMethod,
      paymentName,
      paymentDate,
      receiptImage,
    } = req.body;

    // Default advisor
    let advisorName = "Lin Chen";
    let programDoc = null;
    if (programId) {
      programDoc = await Program.findById(programId);
      if (programDoc?.tutorName) {
        advisorName = programDoc.tutorName;
      }
    }

    const initialTodos = [
      {
        id: "todo-init-1",
        title: "Initial diagnostic & curriculum calibration",
        done: false,
        dueDate: "Within 3 days",
      },
      {
        id: "todo-init-2",
        title: "Live 1-on-1 orientation session with advisor",
        done: false,
        dueDate: "Week 1",
      },
      {
        id: "todo-init-3",
        title: "Module 1 practice exercise submission",
        done: false,
        dueDate: "Week 2",
      },
    ];

    const enrollment = new Enrollment({
      studentId,
      studentName: studentName || "Student",
      studentEmail: studentEmail || "student@example.com",
      programId,
      programTitle: programTitle || (programDoc ? programDoc.title : "Academic Program"),
      advisorName,
      amount: Number(amount) || 120000,
      paymentMethod: paymentMethod || "KBZPay",
      paymentName: paymentName || studentName || "Student",
      paymentDate: paymentDate || new Date(),
      receiptImage,
      status: "pending",
      progress: 62, // default active progress for demo
      completedLessons: 5,
      totalLessons: 8,
      todos: initialTodos,
    });

    const saved = await enrollment.save();

    // Link enrolled program to user
    if (studentId) {
      await User.findByIdAndUpdate(studentId, {
        $addToSet: { enrolledCourses: programId },
      });
    }

    return fMs(res, "Enrollment submitted successfully. Awaiting admin review.", saved, 201);
  } catch (err) {
    next(err);
  }
};

export const updateEnrollmentStatus = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { status } = req.body;
    if (!["pending", "approved", "rejected"].includes(status)) {
      return next(new Error("Invalid status. Must be pending, approved, or rejected."));
    }

    const updated = await Enrollment.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );

    if (!updated) {
      return next(new Error("Enrollment not found"));
    }

    return fMs(res, `Enrollment has been ${status}`, updated);
  } catch (err) {
    next(err);
  }
};

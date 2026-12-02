import { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";
const { fMs } = require("../utils/helper");
import Enrollment from "../models/enrollment";
import Program from "../models/program";
import User from "../models/user";
import { logActivity } from "../utils/activityLogger";

export const getEnrollments = async (req: any, res: Response, next: NextFunction) => {
  try {
    const { studentId, status, summary } = req.query;
    const query: any = {};

    if (studentId && mongoose.Types.ObjectId.isValid(String(studentId))) {
      query.studentId = studentId;
    }
    if (status && status !== "all") {
      query.status = status;
    }

    const projection =
      summary === "true" ? "-receiptImage -paymentSlipUrl -todos -__v" : "-__v";

    const enrollments = await Enrollment.find(query)
      .select(projection)
      .sort({ createdAt: -1 })
      .lean();
    return fMs(res, "Enrollments retrieved successfully", enrollments);
  } catch (err) {
    next(err);
  }
};

export const getMyEnrollments = async (req: any, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?._id;
    const userEmail = req.user?.email;

    const orFilters: any[] = [];
    if (userId && mongoose.Types.ObjectId.isValid(String(userId))) {
      orFilters.push({ studentId: userId });
    }
    if (userEmail) {
      orFilters.push({ studentEmail: String(userEmail).toLowerCase().trim() });
    }

    if (orFilters.length === 0) {
      return fMs(res, "Student enrollments retrieved", []);
    }

    const enrollments = await Enrollment.find({ $or: orFilters }).sort({ createdAt: -1 });
    return fMs(res, "Student enrollments retrieved", enrollments);
  } catch (err) {
    next(err);
  }
};

export const getEnrollmentById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const item = await Enrollment.findById(req.params.id);
    if (!item) {
      return next(new Error("Enrollment not found"));
    }
    return fMs(res, "Enrollment details retrieved", item);
  } catch (err) {
    next(err);
  }
};

export const createEnrollment = async (req: any, res: Response, next: NextFunction) => {
  try {
    const {
      studentId: bodyStudentId,
      studentName: bodyStudentName,
      studentEmail: bodyStudentEmail,
      programId,
      programTitle,
      className,
      level,
      section,
      fbMessengerName,
      codingExperience,
      amount,
      amountPaid,
      paymentMethod,
      paymentName,
      paymentDate,
      receiptImage,
      paymentSlipUrl,
    } = req.body;

    const resolvedStudentId =
      bodyStudentId && mongoose.Types.ObjectId.isValid(String(bodyStudentId))
        ? bodyStudentId
        : req.user?._id && mongoose.Types.ObjectId.isValid(String(req.user._id))
        ? req.user._id
        : null;

    if (!resolvedStudentId) {
      return next(new Error("Please sign in with a valid student account before enrolling."));
    }

    let programDoc = null;
    if (programId && mongoose.Types.ObjectId.isValid(String(programId))) {
      programDoc = await Program.findById(programId);
    } else if (programTitle) {
      programDoc = await Program.findOne({ title: programTitle });
    }

    if (!programDoc) {
      return next(new Error("Selected program could not be found in the database."));
    }

    const resolvedReceipt = receiptImage || paymentSlipUrl;
    if (!resolvedReceipt) {
      return next(new Error("Payment receipt image is required."));
    }

    const resolvedName = bodyStudentName || req.user?.name || paymentName || "Student";
    const resolvedEmail = (bodyStudentEmail || req.user?.email || "student@example.com")
      .toLowerCase()
      .trim();
    const resolvedAmount = Number(amountPaid ?? amount ?? programDoc.tuitionFee ?? programDoc.price ?? 0);

    const enrollment = new Enrollment({
      studentId: resolvedStudentId,
      studentName: resolvedName,
      studentEmail: resolvedEmail,
      programId: programDoc._id,
      programTitle: programDoc.title,
      className: className || programDoc.title,
      level: level || "",
      section: section || "",
      fbMessengerName: fbMessengerName || "",
      codingExperience: codingExperience || "",
      advisorName: programDoc.tutorName || "Assigned Advisor",
      advisorAvatar: programDoc.tutorAvatar || "",
      amount: resolvedAmount,
      paymentMethod: paymentMethod || "KBZPay",
      paymentName: paymentName || resolvedName,
      paymentDate: paymentDate || new Date(),
      receiptImage: resolvedReceipt,
      status: "pending",
      progress: 0,
      completedLessons: 0,
      totalLessons: programDoc.lessonsCount || programDoc.syllabus?.length || 8,
      todos: [],
    });

    const saved = await enrollment.save();

    await User.findByIdAndUpdate(resolvedStudentId, {
      $addToSet: { enrolledCourses: programDoc._id },
    });

    await logActivity({
      req,
      event: "Enrollment payment submitted",
      record: `${resolvedName} · ${programDoc.title}`,
      category: "Payment",
      result: "Pending",
      actorName: resolvedName,
      actorRole: req.user?.role || "student",
      details: `Submitted $${resolvedAmount} via ${paymentMethod || "KBZPay"} for ${programDoc.title}.`,
    });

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

    await logActivity({
      req,
      event:
        status === "approved"
          ? "Payment approved"
          : status === "rejected"
          ? "Payment rejected"
          : "Payment status reset to pending",
      record: `${updated.studentName || "Student"} · ${updated.programTitle}`,
      category: "Payment",
      result:
        status === "approved"
          ? "Approved"
          : status === "rejected"
          ? "Rejected"
          : "Pending",
      details: `Payment of $${updated.amount || 0} (${updated.paymentMethod}) marked ${status}.`,
    });

    return fMs(res, `Enrollment has been ${status}`, updated);
  } catch (err) {
    next(err);
  }
};

export const deleteEnrollment = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const deleted = await Enrollment.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return next(new Error("Enrollment not found"));
    }

    await logActivity({
      req,
      event: "Payment record deleted",
      record: `${deleted.studentName || "Student"} · ${deleted.programTitle}`,
      category: "Payment",
      result: "Deleted",
      details: `Deleted payment record ($${deleted.amount || 0}).`,
    });

    return fMs(res, "Enrollment deleted", { id: req.params.id });
  } catch (err) {
    next(err);
  }
};

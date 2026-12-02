import { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";
const { fMs } = require("../utils/helper");
import Assignment from "../models/assignment";
import Enrollment from "../models/enrollment";

const normalizeAssignmentPayload = (body: Record<string, any>) => {
  const courseName = body.courseTitle || body.course || "General Course";
  const programId =
    body.programId && mongoose.Types.ObjectId.isValid(String(body.programId))
      ? new mongoose.Types.ObjectId(String(body.programId))
      : body.courseId && mongoose.Types.ObjectId.isValid(String(body.courseId))
      ? new mongoose.Types.ObjectId(String(body.courseId))
      : undefined;

  return {
    ...body,
    topic: body.topic || "Homework",
    course: courseName,
    courseTitle: courseName,
    courseId: body.courseId || (programId ? String(programId) : ""),
    ...(programId ? { programId } : {}),
    description: body.description ?? body.meta ?? "",
    referenceUrl: body.referenceUrl ?? "",
    attachmentUrl: body.attachmentUrl ?? "",
    attachmentName: body.attachmentName ?? "",
    meta: body.meta || body.description || "Coursework assignment",
    maxPoints: body.maxPoints !== undefined ? Number(body.maxPoints) : 100,
    status: body.status || "assigned",
  };
};

export const getAssignments = async (req: any, res: Response, next: NextFunction) => {
  try {
    const { courseId, status, all } = req.query;
    const filter: any = {};
    if (courseId && courseId !== "all") {
      filter.$or = [{ courseId }, { courseTitle: courseId }, { course: courseId }];
    }
    if (status && status !== "all") {
      filter.status = status;
    }

    // Scope assignments strictly to enrolled programs for student accounts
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
        return fMs(res, "Assignments retrieved successfully", []);
      }

      const enrolledProgIdStrings = enrollments
        .map((e) => (e.programId ? String(e.programId) : ""))
        .filter(Boolean);
      const enrolledTitles = enrollments
        .map((e) => String(e.programTitle || "").trim())
        .filter(Boolean);

      const matchConditions: any[] = [];
      if (enrolledProgIdStrings.length > 0) {
        matchConditions.push({ courseId: { $in: enrolledProgIdStrings } });
      }
      if (enrolledTitles.length > 0) {
        matchConditions.push({ courseTitle: { $in: enrolledTitles } });
        matchConditions.push({ course: { $in: enrolledTitles } });
      }

      if (matchConditions.length === 0) {
        return fMs(res, "Assignments retrieved successfully", []);
      }

      filter.$and = [...(filter.$and || []), { $or: matchConditions }];
    }

    const assignments = await Assignment.find(filter).sort({ createdAt: -1 });
    return fMs(res, "Assignments retrieved successfully", assignments);
  } catch (err) {
    next(err);
  }
};

export const getAssignmentById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) {
      const notFoundErr: any = new Error("Assignment not found");
      notFoundErr.status = 404;
      return next(notFoundErr);
    }
    return fMs(res, "Assignment retrieved successfully", assignment);
  } catch (err) {
    next(err);
  }
};

export const createAssignment = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const payload = normalizeAssignmentPayload(req.body);
    const newAssignment = await new Assignment(payload).save();
    return fMs(res, "Assignment created successfully", newAssignment, 201);
  } catch (err) {
    next(err);
  }
};

export const updateAssignment = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const existing = await Assignment.findById(req.params.id);
    if (!existing) {
      const notFoundErr: any = new Error("Assignment not found");
      notFoundErr.status = 404;
      return next(notFoundErr);
    }

    const payload = normalizeAssignmentPayload({
      ...existing.toObject(),
      ...req.body,
    });

    const updated = await Assignment.findByIdAndUpdate(req.params.id, payload, { new: true });
    return fMs(res, "Assignment updated successfully", updated);
  } catch (err) {
    next(err);
  }
};

export const deleteAssignment = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const deleted = await Assignment.findByIdAndDelete(req.params.id);
    if (!deleted) {
      const notFoundErr: any = new Error("Assignment not found");
      notFoundErr.status = 404;
      return next(notFoundErr);
    }
    return fMs(res, "Assignment deleted successfully", deleted);
  } catch (err) {
    next(err);
  }
};

export const submitAssignment = async (req: any, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const {
      studentId,
      studentName,
      studentEmail,
      reportLink,
      submissionLink,
      reportFileUrl,
      submissionAttachment,
      notes,
      submissionNotes,
    } = req.body;

    const assignment = await Assignment.findById(id);
    if (!assignment) {
      return next(new Error("Assignment not found"));
    }

    const resolvedStudentId =
      studentId && mongoose.Types.ObjectId.isValid(String(studentId))
        ? studentId
        : req.user?._id && mongoose.Types.ObjectId.isValid(String(req.user._id))
        ? req.user._id
        : undefined;
    const resolvedEmail = String(studentEmail || req.user?.email || "")
      .toLowerCase()
      .trim();
    const resolvedName = studentName || req.user?.name || "Student";

    const existingIdx = assignment.submissions.findIndex((s: any) => {
      if (resolvedEmail && s.studentEmail && s.studentEmail.toLowerCase() === resolvedEmail) {
        return true;
      }
      if (resolvedStudentId && s.studentId && String(s.studentId) === String(resolvedStudentId)) {
        return true;
      }
      return false;
    });

    const nextLink = reportLink || submissionLink || "";
    const nextFile = reportFileUrl || submissionAttachment || "";
    const nextNotes = notes || submissionNotes || "";

    if (existingIdx >= 0) {
      const existingSub = assignment.submissions[existingIdx] as any;
      existingSub.studentName = resolvedName;
      if (resolvedEmail) existingSub.studentEmail = resolvedEmail;
      if (nextLink) existingSub.reportLink = nextLink;
      if (nextFile) existingSub.reportFileUrl = nextFile;
      existingSub.notes = nextNotes;
      existingSub.submittedAt = new Date();
      existingSub.status = "submitted";
    } else {
      assignment.submissions.push({
        studentId: resolvedStudentId,
        studentName: resolvedName,
        studentEmail: resolvedEmail,
        reportLink: nextLink,
        reportFileUrl: nextFile,
        notes: nextNotes,
        submittedAt: new Date(),
        status: "submitted",
      } as any);
    }

    if (assignment.status === "assigned" || assignment.status === "pending") {
      assignment.status = "submitted";
    }
    const saved = await assignment.save();

    return fMs(res, "Assignment submitted successfully", saved);
  } catch (err) {
    next(err);
  }
};

export const gradeSubmission = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id, submissionId } = req.params;
    const { score, feedback } = req.body;

    const assignment = await Assignment.findById(id);
    if (!assignment) {
      const notFoundErr: any = new Error("Assignment not found");
      notFoundErr.status = 404;
      return next(notFoundErr);
    }

    const sub = (assignment.submissions as any).id(submissionId);
    if (!sub) {
      const notFoundErr: any = new Error("Submission not found");
      notFoundErr.status = 404;
      return next(notFoundErr);
    }

    sub.score = score !== undefined ? String(score).trim() : sub.score;
    sub.feedback = feedback !== undefined ? String(feedback).trim() : sub.feedback;
    sub.status = "reviewed";
    sub.gradedAt = new Date();

    const allReviewed =
      assignment.submissions.length > 0 &&
      assignment.submissions.every((s: any) => s.status === "reviewed");
    if (allReviewed) {
      assignment.status = "graded";
    }

    const saved = await assignment.save();
    return fMs(res, "Submission graded and returned to student", saved);
  } catch (err) {
    next(err);
  }
};

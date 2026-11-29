import { Request, Response, NextFunction } from "express";
const { fMs } = require("../utils/helper");
import Assignment from "../models/assignment";

const normalizeAssignmentPayload = (body: Record<string, any>) => {
  const courseName = body.courseTitle || body.course || "General Course";
  return {
    ...body,
    course: courseName,
    courseTitle: courseName,
    description: body.description ?? body.meta ?? "",
    meta: body.meta || body.description || "Coursework assignment",
    maxPoints: body.maxPoints ? Number(body.maxPoints) : 100,
    status: body.status || "assigned",
  };
};

export const getAssignments = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { courseId, status } = req.query;
    const filter: any = {};
    if (courseId && courseId !== "all") {
      filter.$or = [{ courseId }, { courseTitle: courseId }, { course: courseId }];
    }
    if (status && status !== "all") {
      filter.status = status;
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

    const submission = {
      studentId,
      studentName: studentName || "Student",
      reportLink: reportLink || submissionLink || "",
      reportFileUrl: reportFileUrl || submissionAttachment || "",
      notes: notes || submissionNotes || "",
      submittedAt: new Date(),
      status: "submitted" as const,
    };

    assignment.submissions.push(submission as any);
    assignment.status = "submitted";
    const saved = await assignment.save();

    return fMs(res, "Assignment submitted successfully", saved);
  } catch (err) {
    next(err);
  }
};

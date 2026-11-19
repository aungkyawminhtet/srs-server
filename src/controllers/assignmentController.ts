import { Request, Response, NextFunction } from "express";
const { fMs } = require("../utils/helper");
import Assignment from "../models/assignment";

export const getAssignments = async (req: Request, res: Response, next: NextFunction) => {
  try {
    let assignments = await Assignment.find().sort({ dueDateTime: 1 });

    if (assignments.length === 0) {
      const defaultAssignments = [
        {
          title: "Multi-step equations · Practice 03",
          course: "Algebra I, minus the overwhelm",
          advisorName: "Lin Chen",
          dueDate: "Due today, 11:59 PM",
          meta: "8 questions · ~15 mins",
          status: "assigned",
          isCloseDeadline: true,
          deadlineWarning: "Less than 6 hours left to submit before today's cutoff",
        },
        {
          title: "Cell Structure & Osmosis Lab Reflection",
          course: "Science, explored",
          advisorName: "Dr. Maya Patel",
          dueDate: "Due tomorrow, 5:00 PM",
          meta: "Short response · ~20 mins",
          status: "assigned",
          isCloseDeadline: true,
          deadlineWarning: "Due tomorrow before Friday lab check-in",
        },
        {
          title: "Linear inequalities warm-up",
          course: "Algebra I, minus the overwhelm",
          advisorName: "Lin Chen",
          dueDate: "Was due Nov 2",
          meta: "6 questions · ~10 mins",
          status: "missing",
          deadlineWarning: "Overdue by 3 days — please submit for tutor review",
        },
        {
          title: "Graph it: slope & intercepts",
          course: "Algebra I, minus the overwhelm",
          advisorName: "Lin Chen",
          dueDate: "Due Nov 9, 11:59 PM",
          meta: "Interactive worksheet · ~20 mins",
          status: "assigned",
          isCloseDeadline: false,
        },
        {
          title: "Equation balance warm-up",
          course: "Algebra I, minus the overwhelm",
          advisorName: "Lin Chen",
          dueDate: "Submitted Nov 3",
          meta: "Reviewed by Lin Chen",
          status: "done",
          submissions: [
            {
              studentName: "Emma Thant",
              notes: "Completed all 8 equation balancing problems.",
              status: "reviewed",
              score: "7 / 8 correct",
              feedback: "Great job on the double-variable question!",
              submittedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
            },
          ],
        },
      ];

      await Assignment.insertMany(defaultAssignments);
      assignments = await Assignment.find().sort({ dueDateTime: 1 });
    }

    return fMs(res, "Assignments retrieved successfully", assignments);
  } catch (err) {
    next(err);
  }
};

export const submitAssignment = async (req: any, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const { studentId, studentName, reportLink, reportFileUrl, notes } = req.body;

    const assignment = await Assignment.findById(id);
    if (!assignment) {
      return next(new Error("Assignment not found"));
    }

    const submission = {
      studentId,
      studentName: studentName || "Emma Thant",
      reportLink: reportLink || "",
      reportFileUrl: reportFileUrl || "",
      notes: notes || "",
      submittedAt: new Date(),
      status: "submitted",
    };

    assignment.submissions.push(submission as any);
    assignment.status = "done";
    const saved = await assignment.save();

    return fMs(res, "Assignment report submitted to your advisor successfully", saved);
  } catch (err) {
    next(err);
  }
};

export const createAssignment = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const newAssignment = await new Assignment(req.body).save();
    return fMs(res, "Assignment created successfully", newAssignment, 201);
  } catch (err) {
    next(err);
  }
};

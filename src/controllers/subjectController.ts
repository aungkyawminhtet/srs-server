import { Request, Response, NextFunction } from "express";
const { fMs } = require("../utils/helper");
import Subject from "../models/subject";

export const getSubjects = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const subjects = await Subject.find().sort({ name: 1 });
    return fMs(res, "Subjects retrieved successfully", subjects);
  } catch (err) {
    next(err);
  }
};

export const createSubject = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const newSubject = await new Subject(req.body).save();
    return fMs(res, "Subject created successfully", newSubject, 201);
  } catch (err) {
    next(err);
  }
};

export const updateSubject = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const updated = await Subject.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!updated) {
      return next(new Error("Subject not found"));
    }
    return fMs(res, "Subject updated successfully", updated);
  } catch (err) {
    next(err);
  }
};

export const deleteSubject = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const deleted = await Subject.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return next(new Error("Subject not found"));
    }
    return fMs(res, "Subject deleted successfully", deleted);
  } catch (err) {
    next(err);
  }
};

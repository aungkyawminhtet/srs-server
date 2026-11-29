import { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";
const { fMs } = require("../utils/helper");
import Subject from "../models/subject";

export const getSubjects = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { category, status } = req.query;
    const query: any = {};
    if (category && category !== "all") {
      query.category = new RegExp(`^${category}$`, "i");
    }
    if (status && status !== "all") {
      query.status = status;
    }

    const subjects = await Subject.find(query).sort({ name: 1 });
    return fMs(res, "Subjects retrieved successfully", subjects);
  } catch (err) {
    next(err);
  }
};

export const getSubjectById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    let subject = null;

    if (mongoose.Types.ObjectId.isValid(id)) {
      subject = await Subject.findById(id);
    }
    if (!subject) {
      subject = await Subject.findOne({
        $or: [
          { code: id.toUpperCase() },
          { code: id.toLowerCase() },
          { name: new RegExp(`^${id}$`, "i") },
        ],
      });
    }

    if (!subject) {
      return next(new Error("Subject not found"));
    }
    return fMs(res, "Subject retrieved successfully", subject);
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

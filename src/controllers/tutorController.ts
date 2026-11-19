import { Request, Response, NextFunction } from "express";
const { fMs } = require("../utils/helper");
import Tutor from "../models/tutor";

export const getTutors = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { search, all } = req.query;
    const filter: any = all === "true" ? {} : { isActive: true };

    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { subject: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
      ];
    }

    const tutors = await Tutor.find(filter).sort({ rating: -1, createdAt: -1 });
    return fMs(res, "Tutors retrieved successfully", tutors);
  } catch (err) {
    next(err);
  }
};

export const getTutorById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const tutor = await Tutor.findById(req.params.id);
    if (!tutor) {
      return next(new Error("Tutor not found"));
    }
    return fMs(res, "Tutor profile retrieved successfully", tutor);
  } catch (err) {
    next(err);
  }
};

export const createTutor = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const newTutor = await new Tutor(req.body).save();
    return fMs(res, "Tutor created successfully", newTutor, 201);
  } catch (err) {
    next(err);
  }
};

export const updateTutor = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const updated = await Tutor.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!updated) {
      return next(new Error("Tutor not found"));
    }
    return fMs(res, "Tutor updated successfully", updated);
  } catch (err) {
    next(err);
  }
};

export const deleteTutor = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const deleted = await Tutor.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return next(new Error("Tutor not found"));
    }
    return fMs(res, "Tutor deleted successfully", deleted);
  } catch (err) {
    next(err);
  }
};

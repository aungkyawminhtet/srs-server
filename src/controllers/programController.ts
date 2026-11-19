import { Request, Response, NextFunction } from "express";
const { fMs } = require("../utils/helper");
import Program from "../models/program";

export const getPrograms = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { subject, level, search } = req.query;
    const query: any = { isActive: true };

    if (subject && subject !== "all") {
      query.subject = subject;
    }
    if (level && level !== "all") {
      query.level = level;
    }
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
      ];
    }

    const programs = await Program.find(query).sort({ createdAt: -1 });
    return fMs(res, "Programs retrieved successfully", programs);
  } catch (err) {
    next(err);
  }
};

export const getProgramBySlug = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const program = await Program.findOne({ slug: req.params.slug });
    if (!program) {
      return next(new Error("Program not found"));
    }
    return fMs(res, "Program details retrieved", program);
  } catch (err) {
    next(err);
  }
};

export const createProgram = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const slug = req.body.slug || req.body.title.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const newProgram = await new Program({ ...req.body, slug }).save();
    return fMs(res, "Program created successfully", newProgram, 201);
  } catch (err) {
    next(err);
  }
};

export const updateProgram = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const updated = await Program.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!updated) {
      return next(new Error("Program not found"));
    }
    return fMs(res, "Program updated successfully", updated);
  } catch (err) {
    next(err);
  }
};

export const deleteProgram = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const deleted = await Program.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return next(new Error("Program not found"));
    }
    return fMs(res, "Program deleted successfully", deleted);
  } catch (err) {
    next(err);
  }
};

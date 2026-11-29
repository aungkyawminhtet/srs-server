import { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";
const { fMs } = require("../utils/helper");
import Program from "../models/program";

const parseNumericPrice = (val: any, fallback = 240): number => {
  if (typeof val === "number" && !Number.isNaN(val)) return val;
  if (typeof val === "string") {
    const cleaned = val.replace(/[^0-9.]/g, "");
    const parsed = parseFloat(cleaned);
    if (!Number.isNaN(parsed)) return parsed;
  }
  return fallback;
};

const normalizeProgramInput = (body: Record<string, any>) => {
  const subjectVal = body.subject || body.curriculum || "General";
  const gradeVal = body.gradeLevel || body.grades || body.level || "All Levels";
  const statusVal: "active" | "draft" | "archived" =
    body.status || (body.isActive === false ? "archived" : "active");
  const numericPrice = parseNumericPrice(
    body.tuitionFee ?? body.price ?? body.priceText,
    240
  );
  const priceText =
    body.priceText ||
    (typeof body.price === "string" ? body.price : `$${numericPrice}/month`);

  return {
    ...body,
    title: String(body.title || ""),
    subject: subjectVal,
    curriculum: body.curriculum || subjectVal,
    category: body.category || subjectVal,
    gradeLevel: gradeVal,
    level: gradeVal,
    format: body.format || "One-to-one",
    description: body.description ?? "",
    headline: body.headline || body.description || "",
    overview: body.overview || body.description || "",
    price: numericPrice,
    tuitionFee: numericPrice,
    priceText,
    currency: body.currency || body.priceCurrency || "USD",
    priceCurrency: body.priceCurrency || body.currency || "USD",
    status: statusVal,
    isActive: statusVal === "active",
  };
};

export const getPrograms = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { subject, curriculum, level, gradeLevel, status, search, all } = req.query;
    const query: any = {};

    if (all !== "true") {
      query.isActive = { $ne: false };
      query.status = { $nin: ["draft", "archived"] };
    } else if (status && status !== "all") {
      query.status = status;
    }

    const subjFilter = (subject || curriculum) as string | undefined;
    if (subjFilter && subjFilter !== "all") {
      query.$and = [
        ...(query.$and || []),
        {
          $or: [
            { subject: new RegExp(subjFilter, "i") },
            { curriculum: new RegExp(subjFilter, "i") },
          ],
        },
      ];
    }

    const gradeFilter = (gradeLevel || level) as string | undefined;
    if (gradeFilter && gradeFilter !== "all") {
      query.$and = [
        ...(query.$and || []),
        {
          $or: [
            { gradeLevel: new RegExp(gradeFilter, "i") },
            { level: new RegExp(gradeFilter, "i") },
          ],
        },
      ];
    }

    if (search) {
      query.$and = [
        ...(query.$and || []),
        {
          $or: [
            { title: { $regex: search, $options: "i" } },
            { description: { $regex: search, $options: "i" } },
            { subject: { $regex: search, $options: "i" } },
          ],
        },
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
    const { slug } = req.params;
    let program = null;

    if (mongoose.Types.ObjectId.isValid(slug)) {
      program = await Program.findById(slug);
    }
    if (!program) {
      program = await Program.findOne({ slug: slug.toLowerCase() });
    }

    if (!program) {
      const notFoundErr: any = new Error("Program not found");
      notFoundErr.status = 404;
      return next(notFoundErr);
    }
    return fMs(res, "Program details retrieved", program);
  } catch (err) {
    next(err);
  }
};

export const createProgram = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const normalized = normalizeProgramInput(req.body);
    let baseSlug = (
      req.body.slug ||
      normalized.title
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
    ) || `program-${Date.now()}`;

    const existing = await Program.findOne({ slug: baseSlug });
    if (existing) {
      baseSlug = `${baseSlug}-${Date.now().toString().slice(-4)}`;
    }

    const newProgram = await new Program({ ...normalized, slug: baseSlug }).save();
    return fMs(res, "Program created successfully", newProgram, 201);
  } catch (err) {
    next(err);
  }
};

export const updateProgram = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const existing = await Program.findById(req.params.id);
    if (!existing) {
      const notFoundErr: any = new Error("Program not found");
      notFoundErr.status = 404;
      return next(notFoundErr);
    }

    const normalized = normalizeProgramInput({
      ...existing.toObject(),
      ...req.body,
    });

    const updated = await Program.findByIdAndUpdate(req.params.id, normalized, {
      new: true,
    });
    return fMs(res, "Program updated successfully", updated);
  } catch (err) {
    next(err);
  }
};

export const deleteProgram = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const deleted = await Program.findByIdAndDelete(req.params.id);
    if (!deleted) {
      const notFoundErr: any = new Error("Program not found");
      notFoundErr.status = 404;
      return next(notFoundErr);
    }
    return fMs(res, "Program deleted successfully", deleted);
  } catch (err) {
    next(err);
  }
};

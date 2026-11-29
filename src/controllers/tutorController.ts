import { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";
const { fMs } = require("../utils/helper");
import Tutor from "../models/tutor";

const normalizeTutorPayload = (body: Record<string, any>) => {
  const specs: string[] = Array.isArray(body.specialization) && body.specialization.length > 0
    ? body.specialization
    : body.subject
    ? String(body.subject)
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : ["Academic Mentoring"];

  const primarySubject = body.subject || specs[0] || "Academic Mentoring";
  const roleTitle = body.title || body.role || "Academic Mentor & Advisor";
  const statusVal: "active" | "inactive" =
    body.status || (body.isActive === false ? "inactive" : "active");

  const safeEmail =
    body.email && String(body.email).trim()
      ? String(body.email).trim().toLowerCase()
      : `${String(body.name || "tutor")
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, ".")}.${Date.now().toString().slice(-4)}@funandlearn.edu`;

  return {
    ...body,
    email: safeEmail,
    subject: primarySubject,
    specialization: specs,
    title: roleTitle,
    role: roleTitle,
    bio: body.bio || "Dedicated academic mentor committed to student growth and conceptual clarity.",
    languages:
      Array.isArray(body.languages) && body.languages.length > 0
        ? body.languages
        : ["English"],
    status: statusVal,
    isActive: statusVal === "active",
  };
};

export const getTutors = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { search, specialization, status, all } = req.query;
    const filter: any = all === "true" ? {} : { isActive: { $ne: false }, status: { $ne: "inactive" } };

    if (status && status !== "all") {
      filter.status = status;
    }

    if (specialization && specialization !== "all") {
      filter.$and = [
        ...(filter.$and || []),
        {
          $or: [
            { subject: { $regex: specialization, $options: "i" } },
            { specialization: { $elemMatch: { $regex: specialization, $options: "i" } } },
          ],
        },
      ];
    }

    if (search) {
      filter.$and = [
        ...(filter.$and || []),
        {
          $or: [
            { name: { $regex: search, $options: "i" } },
            { subject: { $regex: search, $options: "i" } },
            { title: { $regex: search, $options: "i" } },
            { role: { $regex: search, $options: "i" } },
            { email: { $regex: search, $options: "i" } },
          ],
        },
      ];
    }

    const tutors = await Tutor.find(filter).sort({ createdAt: -1 });
    return fMs(res, "Tutors retrieved successfully", tutors);
  } catch (err) {
    next(err);
  }
};

export const getTutorById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    let tutor = null;

    if (mongoose.Types.ObjectId.isValid(id)) {
      tutor = await Tutor.findById(id);
    }
    if (!tutor) {
      const namePattern = id.replace(/-/g, "[\\s-]+");
      tutor = await Tutor.findOne({ name: new RegExp(`^${namePattern}$`, "i") });
    }

    if (!tutor) {
      const notFoundErr: any = new Error("Tutor not found");
      notFoundErr.status = 404;
      return next(notFoundErr);
    }
    return fMs(res, "Tutor profile retrieved successfully", tutor);
  } catch (err) {
    next(err);
  }
};

export const createTutor = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const payload = normalizeTutorPayload(req.body);
    // Upsert by email if email already exists so hiring an instructor with same email updates cleanly
    const existing = await Tutor.findOne({ email: payload.email });
    if (existing) {
      const updated = await Tutor.findByIdAndUpdate(existing._id, payload, { new: true });
      return fMs(res, "Tutor profile synced successfully", updated, 200);
    }
    const newTutor = await new Tutor(payload).save();
    return fMs(res, "Tutor created successfully", newTutor, 201);
  } catch (err) {
    next(err);
  }
};

export const updateTutor = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const existing = await Tutor.findById(req.params.id);
    if (!existing) {
      const notFoundErr: any = new Error("Tutor not found");
      notFoundErr.status = 404;
      return next(notFoundErr);
    }

    const payload = normalizeTutorPayload({
      ...existing.toObject(),
      ...req.body,
    });

    const updated = await Tutor.findByIdAndUpdate(req.params.id, payload, { new: true });
    return fMs(res, "Tutor updated successfully", updated);
  } catch (err) {
    next(err);
  }
};

export const deleteTutor = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const deleted = await Tutor.findByIdAndDelete(req.params.id);
    if (!deleted) {
      const notFoundErr: any = new Error("Tutor not found");
      notFoundErr.status = 404;
      return next(notFoundErr);
    }
    return fMs(res, "Tutor deleted successfully", deleted);
  } catch (err) {
    next(err);
  }
};

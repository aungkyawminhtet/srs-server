import { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";
const { fMs } = require("../utils/helper");
import LibraryItem from "../models/libraryItem";
import Enrollment from "../models/enrollment";

export const getLibraryItems = async (req: any, res: Response, next: NextFunction) => {
  try {
    const { type, course, search, all } = req.query;
    const query: any = {};

    if (type && type !== "all") {
      query.type = type;
    }
    if (course && course !== "all") {
      query.course = course;
    }
    if (search) {
      query.$and = [
        ...(query.$and || []),
        {
          $or: [
            { title: { $regex: search, $options: "i" } },
            { description: { $regex: search, $options: "i" } },
          ],
        },
      ];
    }

    // Scope library materials strictly to enrolled courses for student accounts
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
            }).select("programTitle")
          : [];

      if (enrollments.length === 0) {
        return fMs(res, "Library materials retrieved successfully", []);
      }

      const enrolledTitles = enrollments
        .map((e) => String(e.programTitle || "").trim())
        .filter(Boolean);

      if (enrolledTitles.length === 0) {
        return fMs(res, "Library materials retrieved successfully", []);
      }

      query.$and = [
        ...(query.$and || []),
        {
          $or: [
            { course: { $in: enrolledTitles } },
            { courseTitle: { $in: enrolledTitles } },
          ],
        },
      ];
    }

    const items = await LibraryItem.find(query).sort({ createdAt: -1 });
    return fMs(res, "Library materials retrieved successfully", items);
  } catch (err) {
    next(err);
  }
};

export const getLibraryItemById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const item = await LibraryItem.findById(req.params.id);
    if (!item) {
      const err: any = new Error("Material not found");
      err.status = 404;
      return next(err);
    }
    return fMs(res, "Library material retrieved successfully", item);
  } catch (err) {
    next(err);
  }
};

export const createLibraryItem = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const newItem = await new LibraryItem(req.body).save();
    return fMs(res, "Library material uploaded successfully", newItem, 201);
  } catch (err) {
    next(err);
  }
};

export const updateLibraryItem = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const updated = await LibraryItem.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!updated) {
      const err: any = new Error("Material not found");
      err.status = 404;
      return next(err);
    }
    return fMs(res, "Library material updated successfully", updated);
  } catch (err) {
    next(err);
  }
};

export const deleteLibraryItem = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const deleted = await LibraryItem.findByIdAndDelete(req.params.id);
    if (!deleted) {
      const err: any = new Error("Material not found");
      err.status = 404;
      return next(err);
    }
    return fMs(res, "Library material deleted successfully", { id: req.params.id });
  } catch (err) {
    next(err);
  }
};

export const toggleSaveLibraryItem = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const item = await LibraryItem.findById(req.params.id);
    if (!item) {
      return next(new Error("Material not found"));
    }
    item.isSavedByUser = !item.isSavedByUser;
    await item.save();
    return fMs(
      res,
      item.isSavedByUser ? "Saved to your library" : "Removed from your library",
      item
    );
  } catch (err) {
    next(err);
  }
};

import { Request, Response, NextFunction } from "express";
const { fMs } = require("../utils/helper");
import LibraryItem from "../models/libraryItem";

export const getLibraryItems = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { type, course, search } = req.query;
    const query: any = {};

    if (type && type !== "all") {
      query.type = type;
    }
    if (course && course !== "all") {
      query.course = course;
    }
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
      ];
    }

    let items = await LibraryItem.find(query).sort({ createdAt: -1 });

    if (items.length === 0 && !search && (!type || type === "all")) {
      const defaultItems = [
        {
          title: "Algebra I: Linear Equations Cheat Sheet & Formula Guide",
          type: "pdf",
          course: "Algebra I, minus the overwhelm",
          subject: "Mathematics",
          description: "Comprehensive step-by-step formula reference for two-step and multi-step equations.",
          fileSize: "2.4 MB",
          fileUrl: "/downloads/algebra-linear-equations-guide.pdf",
          downloads: 142,
          uploadedBy: "Lin Chen",
        },
        {
          title: "Cell Structure & Organelles Microscopic Diagram Pack",
          type: "image",
          course: "Science, explored",
          subject: "Biology",
          description: "High-resolution labeled microscopy slides for plant and animal cells.",
          fileSize: "8.1 MB",
          fileUrl: "/downloads/cell-structure-diagrams.png",
          downloads: 98,
          uploadedBy: "Dr. Maya Patel",
        },
        {
          title: "Solving Equations Balance Method Visual Walkthrough",
          type: "video",
          course: "Algebra I, minus the overwhelm",
          subject: "Mathematics",
          description: "12-minute interactive video walkthrough showing the scale balance method.",
          fileSize: "45.0 MB",
          fileUrl: "/downloads/balance-method-lesson.mp4",
          downloads: 215,
          uploadedBy: "Lin Chen",
        },
        {
          title: "Scientific Method Hypothesis Template & Experiment Log",
          type: "document",
          course: "Science, explored",
          subject: "Biology",
          description: "Structured worksheet document for writing testable hypotheses and logging lab variables.",
          fileSize: "1.1 MB",
          fileUrl: "/downloads/scientific-method-template.docx",
          downloads: 77,
          uploadedBy: "Dr. Maya Patel",
        },
      ];

      await LibraryItem.insertMany(defaultItems);
      items = await LibraryItem.find().sort({ createdAt: -1 });
    }

    return fMs(res, "Library materials retrieved successfully", items);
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

export const toggleSaveLibraryItem = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const item = await LibraryItem.findById(req.params.id);
    if (!item) {
      return next(new Error("Material not found"));
    }
    item.isSavedByUser = !item.isSavedByUser;
    await item.save();
    return fMs(res, item.isSavedByUser ? "Saved to your library" : "Removed from your library", item);
  } catch (err) {
    next(err);
  }
};

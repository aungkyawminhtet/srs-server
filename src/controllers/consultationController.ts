import { Request, Response, NextFunction } from "express";
const { fMs } = require("../utils/helper");
import Consultation from "../models/consultation";
import { logActivity } from "../utils/activityLogger";

export const createConsultation = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const {
      fullName,
      email,
      phone,
      grade,
      programId,
      programTitle,
      preferredDate,
      preferredTime,
      timezone,
      notes,
    } = req.body;

    if (!fullName || !email || !phone || !grade || !programTitle) {
      return next(
        new Error(
          "Full name, email, phone number, grade, and program are required"
        )
      );
    }

    const created = await new Consultation({
      fullName: String(fullName).trim(),
      email: String(email).trim().toLowerCase(),
      phone: String(phone).trim(),
      grade: String(grade).trim(),
      programId: programId || undefined,
      programTitle: String(programTitle).trim(),
      preferredDate: String(preferredDate || new Date().toISOString().slice(0, 10)).trim(),
      preferredTime: String(preferredTime || "4:00 PM").trim(),
      timezone: timezone ? String(timezone).trim() : "Local Time",
      notes: notes ? String(notes).trim() : "",
      status: "pending",
      isRead: false,
    }).save();

    await logActivity({
      req,
      event: "Consultation request submitted",
      record: `${created.fullName} · ${created.programTitle}`,
      category: "Consultation",
      result: "Pending",
      actorName: (req as any).user?.name || created.fullName,
      actorRole: (req as any).user?.role || "guest",
      details: `${created.requestCode} for ${created.programTitle} (${created.preferredDate} ${created.preferredTime}).`,
    });

    return fMs(res, "Consultation request submitted successfully", created, 201);
  } catch (err) {
    next(err);
  }
};

export const getConsultations = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { status } = req.query;
    const filter: Record<string, any> = {};
    if (status === "pending" || status === "complete") {
      filter.status = status;
    }

    const consultations = await Consultation.find(filter)
      .sort({ createdAt: -1 })
      .select("-__v")
      .lean();

    return fMs(res, "Consultations retrieved successfully", consultations);
  } catch (err) {
    next(err);
  }
};

export const updateConsultation = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { status, isRead, notes, preferredDate, preferredTime } = req.body;
    const updateData: Record<string, any> = {};

    if (status === "pending" || status === "complete") {
      updateData.status = status;
    }
    if (typeof isRead === "boolean") {
      updateData.isRead = isRead;
    }
    if (notes !== undefined) {
      updateData.notes = String(notes).trim();
    }
    if (preferredDate) {
      updateData.preferredDate = String(preferredDate).trim();
    }
    if (preferredTime) {
      updateData.preferredTime = String(preferredTime).trim();
    }

    const updated = await Consultation.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    ).select("-__v");

    if (!updated) {
      return next(new Error("Consultation request not found"));
    }

    if (status === "complete" || status === "pending") {
      await logActivity({
        req,
        event:
          status === "complete"
            ? "Consultation marked complete"
            : "Consultation reopened as pending",
        record: `${updated.fullName} · ${updated.requestCode}`,
        category: "Consultation",
        result: status === "complete" ? "Completed" : "Pending",
        details: `Consultation for ${updated.programTitle} set to ${status}.`,
      });
    }

    return fMs(res, "Consultation updated successfully", updated);
  } catch (err) {
    next(err);
  }
};

export const markAllConsultationsRead = async (
  _req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    await Consultation.updateMany({ isRead: false }, { $set: { isRead: true } });
    return fMs(res, "All consultation notifications marked as read", { ok: true });
  } catch (err) {
    next(err);
  }
};

export const deleteConsultation = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const deleted = await Consultation.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return next(new Error("Consultation request not found"));
    }

    await logActivity({
      req,
      event: "Consultation request deleted",
      record: `${deleted.fullName} · ${deleted.requestCode}`,
      category: "Consultation",
      result: "Deleted",
      details: `Removed consultation inquiry for ${deleted.programTitle}.`,
    });

    return fMs(res, "Consultation deleted successfully", { _id: deleted._id });
  } catch (err) {
    next(err);
  }
};

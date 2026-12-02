import { Request, Response, NextFunction } from "express";
import { logActivity } from "../utils/activityLogger";
import mongoose from "mongoose";
const { fMs, encode } = require("../utils/helper");
import Tutor from "../models/tutor";
import Program from "../models/program";
import Subject from "../models/subject";
import User from "../models/user";

const toObjectIdStrings = (input: any): string[] => {
  if (!input) return [];
  const arr = Array.isArray(input) ? input : [input];
  const ids = arr
    .map((item) => {
      if (!item) return "";
      if (typeof item === "string") return item.trim();
      if (typeof item === "object" && item._id) return String(item._id);
      return String(item);
    })
    .filter((id) => mongoose.Types.ObjectId.isValid(id));
  return Array.from(new Set(ids));
};

const normalizeTutorPayload = async (body: Record<string, any>) => {
  const subjectIds = toObjectIdStrings(body.subjectIds);
  const programIds = toObjectIdStrings(body.programIds);

  // Resolve subject names strictly from explicitly connected Subject documents
  let connectedSubjectNames: string[] = [];
  if (subjectIds.length > 0) {
    const linkedSubjects = await Subject.find({ _id: { $in: subjectIds } }).select("name");
    connectedSubjectNames = linkedSubjects.map((s) => s.name).filter(Boolean);
  }

  const manualSpecs: string[] =
    Array.isArray(body.specialization) && body.specialization.length > 0
      ? body.specialization.map((s: any) => String(s).trim()).filter(Boolean)
      : body.subject
      ? String(body.subject)
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

  const mergedSpecs = Array.from(
    new Set([
      ...connectedSubjectNames,
      ...(connectedSubjectNames.length > 0 ? [] : manualSpecs),
      ...manualSpecs.filter((s) => s !== "Academic Mentoring"),
    ])
  );

  const specs = mergedSpecs.length > 0 ? mergedSpecs : ["Academic Mentoring"];
  const primarySubject = connectedSubjectNames[0] || body.subject || specs[0] || "Academic Mentoring";
  const roleTitle = body.title || body.role || "Academic Mentor & Advisor";
  const statusVal: "active" | "inactive" =
    body.status || (body.isActive === false ? "inactive" : "active");

  const safeEmail =
    body.email && String(body.email).trim()
      ? String(body.email).trim().toLowerCase()
      : `${String(body.name || "tutor")
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, ".")}.${Date.now().toString().slice(-4)}@funandlearn.edu`;

  const cleanBody = { ...body };
  delete cleanBody.password;

  return {
    ...cleanBody,
    email: safeEmail,
    subject: primarySubject,
    specialization: specs,
    subjectIds,
    programIds,
    title: roleTitle,
    role: roleTitle,
    bio:
      body.bio ||
      "Dedicated academic mentor committed to student growth and conceptual clarity.",
    languages:
      Array.isArray(body.languages) && body.languages.length > 0
        ? body.languages
        : ["English"],
    availability: Array.isArray(body.availability)
      ? body.availability.map((s: any) => String(s).trim()).filter(Boolean)
      : [],
    sessionIncludes: Array.isArray(body.sessionIncludes)
      ? body.sessionIncludes.map((s: any) => String(s).trim()).filter(Boolean)
      : [],
    status: statusVal,
    isActive: statusVal === "active",
  };
};

async function syncTutorConnectionsAndAccount(
  tutorDoc: any,
  rawBody: Record<string, any>,
  previousProgramIds: string[] = []
) {
  const tutorId = tutorDoc._id;
  const nextProgramIds = toObjectIdStrings(tutorDoc.programIds);

  // 1. Sync connected Programs (Program.instructorIds + primary tutor fallback)
  if (nextProgramIds.length > 0) {
    await Program.updateMany(
      { _id: { $in: nextProgramIds } },
      { $addToSet: { instructorIds: tutorId } }
    );

    // Update lead tutor metadata on programs that still have placeholder faculty or match this tutor
    const linkedProgs = await Program.find({ _id: { $in: nextProgramIds } });
    for (const prog of linkedProgs) {
      if (
        !prog.tutorId ||
        String(prog.tutorId) === String(tutorId) ||
        prog.tutorName === "Academic Faculty"
      ) {
        prog.tutorId = tutorId;
        prog.tutorName = tutorDoc.name;
        prog.tutorRole = tutorDoc.title || tutorDoc.role || "Academic Mentor";
        prog.tutorAvatar = tutorDoc.avatar || "";
        await prog.save();
      }
    }
  }

  const removedProgramIds = previousProgramIds.filter(
    (id) => !nextProgramIds.includes(id)
  );
  if (removedProgramIds.length > 0) {
    await Program.updateMany(
      { _id: { $in: removedProgramIds } },
      { $pull: { instructorIds: tutorId } }
    );
  }

  // 2. Provision / sync Instructor User login account
  if (tutorDoc.email) {
    let user = tutorDoc.userId ? await User.findById(tutorDoc.userId) : null;
    if (!user) {
      user = await User.findOne({ email: tutorDoc.email });
    }

    const rawPassword = rawBody.password ? String(rawBody.password).trim() : "";

    if (!user) {
      const encodedPassword = encode(rawPassword.length >= 6 ? rawPassword : "teach2026!");
      user = await new User({
        name: tutorDoc.name,
        email: tutorDoc.email,
        phone: tutorDoc.phone || "",
        avatar: tutorDoc.avatar || "",
        role: "instructor",
        status: tutorDoc.status === "inactive" ? "suspended" : "active",
        assignedCourses: nextProgramIds,
        password: encodedPassword,
      }).save();
    } else {
      user.name = tutorDoc.name;
      user.email = tutorDoc.email;
      if (tutorDoc.phone !== undefined) user.phone = tutorDoc.phone || "";
      if (tutorDoc.avatar !== undefined) user.avatar = tutorDoc.avatar || "";
      if (user.role !== "admin") {
        user.role = "instructor";
      }
      user.status = tutorDoc.status === "inactive" ? "suspended" : "active";
      user.assignedCourses = nextProgramIds.map(
        (id) => new mongoose.Types.ObjectId(id)
      );
      if (rawPassword.length >= 6) {
        user.password = encode(rawPassword);
      }
      await user.save();
    }

    if (String(tutorDoc.userId || "") !== String(user._id)) {
      tutorDoc.userId = user._id;
      await tutorDoc.save();
    }
  }
}

export const getTutors = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { search, specialization, programId, subjectId, status, all } = req.query;
    const filter: any =
      all === "true" ? {} : { isActive: { $ne: false }, status: { $ne: "inactive" } };

    if (status && status !== "all") {
      filter.status = status;
    }

    if (programId && mongoose.Types.ObjectId.isValid(String(programId))) {
      filter.programIds = new mongoose.Types.ObjectId(String(programId));
    }

    if (subjectId && mongoose.Types.ObjectId.isValid(String(subjectId))) {
      filter.subjectIds = new mongoose.Types.ObjectId(String(subjectId));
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

    const tutors = await Tutor.find(filter).sort({ createdAt: -1 }).lean();
    return fMs(res, "Tutors retrieved successfully", tutors);
  } catch (err) {
    next(err);
  }
};

export const getMyTutorProfile = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const reqUser = (req as any).user;
    if (!reqUser) {
      const err: any = new Error("Unauthorized");
      err.status = 401;
      return next(err);
    }

    let tutor = null;
    if (reqUser._id && mongoose.Types.ObjectId.isValid(String(reqUser._id))) {
      tutor = await Tutor.findOne({ userId: reqUser._id });
    }
    if (!tutor && reqUser.email) {
      tutor = await Tutor.findOne({ email: String(reqUser.email).toLowerCase() });
    }

    if (!tutor) {
      return fMs(res, "No linked tutor profile found", null);
    }
    return fMs(res, "Tutor profile retrieved successfully", tutor);
  } catch (err) {
    next(err);
  }
};

export const updateMyTutorProfile = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const reqUser = (req as any).user;
    if (!reqUser) {
      const err: any = new Error("Unauthorized");
      err.status = 401;
      return next(err);
    }

    let tutor = null;
    if (reqUser._id && mongoose.Types.ObjectId.isValid(String(reqUser._id))) {
      tutor = await Tutor.findOne({ userId: reqUser._id });
    }
    if (!tutor && reqUser.email) {
      tutor = await Tutor.findOne({ email: String(reqUser.email).toLowerCase() });
    }

    if (!tutor) {
      const err: any = new Error("Tutor profile not found for this instructor account");
      err.status = 404;
      return next(err);
    }

    const allowedFields: Record<string, any> = {};
    if (Array.isArray(req.body.availability)) {
      allowedFields.availability = req.body.availability
        .map((s: any) => String(s).trim())
        .filter(Boolean);
    }
    if (Array.isArray(req.body.sessionIncludes)) {
      allowedFields.sessionIncludes = req.body.sessionIncludes
        .map((s: any) => String(s).trim())
        .filter(Boolean);
    }
    if (typeof req.body.bio === "string") allowedFields.bio = req.body.bio.trim();
    if (typeof req.body.title === "string" && req.body.title.trim()) {
      allowedFields.title = req.body.title.trim();
      allowedFields.role = req.body.title.trim();
    }
    if (typeof req.body.education === "string") allowedFields.education = req.body.education.trim();
    if (typeof req.body.gradeRange === "string") allowedFields.gradeRange = req.body.gradeRange.trim();
    if (Array.isArray(req.body.languages) && req.body.languages.length > 0) {
      allowedFields.languages = req.body.languages
        .map((s: any) => String(s).trim())
        .filter(Boolean);
    }

    const updated = await Tutor.findByIdAndUpdate(
      tutor._id,
      { $set: allowedFields },
      { new: true }
    );

    if (updated) {
      await logActivity({
        req,
        event: "Tutor profile updated",
        record: updated.name,
        category: "Tutor",
        result: "Updated",
        details: `${updated.name} updated public availability and session highlights.`,
      });
    }

    return fMs(res, "Tutor public profile updated successfully", updated);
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
    const payload = await normalizeTutorPayload(req.body);
    const existing = await Tutor.findOne({ email: payload.email });
    if (existing) {
      const prevProgIds = toObjectIdStrings(existing.programIds);
      const updated = await Tutor.findByIdAndUpdate(existing._id, payload, {
        new: true,
      });
      if (updated) {
        await syncTutorConnectionsAndAccount(updated, req.body, prevProgIds);
      }
      return fMs(res, "Instructor profile synced successfully", updated, 200);
    }

    const newTutor = await new Tutor(payload).save();
    await syncTutorConnectionsAndAccount(newTutor, req.body, []);

    await logActivity({
      req,
      event: "Tutor created",
      record: newTutor.name,
      category: "Tutor",
      result: "Created",
      details: `Added tutor ${newTutor.name} (${newTutor.email || "no email"}).`,
    });

    return fMs(res, "Instructor created successfully", newTutor, 201);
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

    const prevProgIds = toObjectIdStrings(existing.programIds);
    const payload = await normalizeTutorPayload({
      ...existing.toObject(),
      ...req.body,
    });

    const updated = await Tutor.findByIdAndUpdate(req.params.id, payload, { new: true });
    if (updated) {
      await syncTutorConnectionsAndAccount(updated, req.body, prevProgIds);
      await logActivity({
        req,
        event: "Tutor updated",
        record: updated.name,
        category: "Tutor",
        result: "Updated",
        details: `Updated tutor profile for ${updated.name} (status: ${updated.status || "active"}).`,
      });
    }
    return fMs(res, "Instructor updated successfully", updated);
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

    await Program.updateMany(
      { instructorIds: deleted._id },
      { $pull: { instructorIds: deleted._id } }
    );

    if (deleted.userId) {
      await User.findOneAndDelete({ _id: deleted.userId, role: { $in: ["instructor", "tutor"] } });
    } else if (deleted.email) {
      await User.findOneAndDelete({ email: deleted.email, role: { $in: ["instructor", "tutor"] } });
    }

    await logActivity({
      req,
      event: "Tutor deleted",
      record: deleted.name,
      category: "Tutor",
      result: "Deleted",
      details: `Removed tutor ${deleted.name}.`,
    });

    return fMs(res, "Instructor deleted successfully", deleted);
  } catch (err) {
    next(err);
  }
};

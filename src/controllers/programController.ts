import { Request, Response, NextFunction } from "express";
import { logActivity } from "../utils/activityLogger";
import mongoose from "mongoose";
const { fMs } = require("../utils/helper");
import Program from "../models/program";
import Subject from "../models/subject";
import Tutor from "../models/tutor";
import User from "../models/user";
import Enrollment from "../models/enrollment";

const parseNumericPrice = (val: any, fallback = 240): number => {
  if (typeof val === "number" && !Number.isNaN(val)) return val;
  if (typeof val === "string") {
    const cleaned = val.replace(/[^0-9.]/g, "");
    const parsed = parseFloat(cleaned);
    if (!Number.isNaN(parsed)) return parsed;
  }
  return fallback;
};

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

const normalizeSyllabus = (syllabus: any) => {
  if (!Array.isArray(syllabus)) return undefined;
  const validStatuses = new Set(["pending", "in_progress", "completed"]);
  return syllabus
    .filter((m) => m && (m.title || m.description || m.desc))
    .map((m, idx) => {
      const descVal = String(m.description ?? m.desc ?? "").trim();
      const rawTopics = Array.isArray(m.topics)
        ? m.topics.map((t: any) => String(t).trim()).filter(Boolean)
        : [];
      const rawStatus = String(m.status || "pending").toLowerCase();
      const status = (validStatuses.has(rawStatus) ? rawStatus : "pending") as
        | "pending"
        | "in_progress"
        | "completed";
      return {
        moduleNumber: Number(m.moduleNumber) || idx + 1,
        title: String(m.title || `Module ${idx + 1}`).trim(),
        desc: descVal,
        description: descVal,
        hours: m.hours !== undefined && m.hours !== "" ? Number(m.hours) : undefined,
        topics: rawTopics,
        status,
      };
    });
};

const computeSyllabusProgress = (syllabus?: Array<{ status?: string }>) => {
  const list = Array.isArray(syllabus) ? syllabus : [];
  const totalModules = list.length;
  const completedModules = list.filter((m) => m?.status === "completed").length;
  const progress =
    totalModules > 0 ? Math.round((completedModules / totalModules) * 100) : 0;
  return { progress, completedModules, totalModules };
};

async function syncEnrollmentProgressAndCertificates(programDoc: any) {
  if (!programDoc?._id) return;
  const { progress, completedModules, totalModules } = computeSyllabusProgress(
    programDoc.syllabus
  );

  await Enrollment.updateMany(
    { programId: programDoc._id, status: { $ne: "rejected" } },
    {
      $set: {
        progress,
        completedLessons: completedModules,
        totalLessons: totalModules > 0 ? totalModules : programDoc.lessonsCount || 0,
      },
    }
  );

  if (progress === 100 && totalModules > 0) {
    const eligible = await Enrollment.find({
      programId: programDoc._id,
      status: "approved",
      $or: [
        { certificateCode: { $exists: false } },
        { certificateCode: "" },
        { certificateCode: null },
      ],
    });

    const year = new Date().getFullYear();
    for (const enr of eligible) {
      const suffix = String(enr._id).slice(-6).toUpperCase();
      enr.certificateCode = `CERT-${year}-${suffix}`;
      enr.certificateIssuedAt = new Date();
      await enr.save();
    }
  }
}

const normalizeProgramInput = (body: Record<string, any>, isUpdate = false) => {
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

  const descriptionVal = body.description !== undefined ? String(body.description) : "";
  const headlineVal =
    body.headline !== undefined
      ? String(body.headline)
      : isUpdate
      ? ""
      : descriptionVal;
  const overviewVal =
    body.overview !== undefined
      ? String(body.overview)
      : isUpdate
      ? descriptionVal
      : descriptionVal;

  const normalized: Record<string, any> = {
    ...body,
    subjectId:
      body.subjectId && mongoose.Types.ObjectId.isValid(String(body.subjectId))
        ? body.subjectId
        : null,
    tutorId:
      body.tutorId && mongoose.Types.ObjectId.isValid(String(body.tutorId))
        ? body.tutorId
        : undefined,
    title: String(body.title || "").trim(),
    subject: subjectVal,
    curriculum: body.curriculum || subjectVal,
    category: body.category || subjectVal,
    gradeLevel: gradeVal,
    level: gradeVal,
    format: body.format || "One-to-one",
    description: descriptionVal,
    headline: headlineVal,
    overview: overviewVal,
    duration: body.duration ? String(body.duration).trim() : "60 min",
    lessonsCount:
      body.lessonsCount !== undefined && !Number.isNaN(Number(body.lessonsCount))
        ? Number(body.lessonsCount)
        : 8,
    scheduleOptions: body.scheduleOptions
      ? String(body.scheduleOptions).trim()
      : "Flexible weekday & weekend slots",
    iconName: body.iconName || "BookOpen",
    price: numericPrice,
    tuitionFee: numericPrice,
    priceText,
    currency: body.currency || body.priceCurrency || "USD",
    priceCurrency: body.priceCurrency || body.currency || "USD",
    status: statusVal,
    isActive: statusVal === "active",
  };

  if (Array.isArray(body.features)) {
    normalized.features = body.features
      .map((f: any) => String(f).trim())
      .filter(Boolean);
  }

  const parsedSyllabus = normalizeSyllabus(body.syllabus);
  if (parsedSyllabus !== undefined) {
    normalized.syllabus = parsedSyllabus;
    normalized.progress = computeSyllabusProgress(parsedSyllabus).progress;
  }

  return normalized;
};

async function syncSubjectProgramCount(subjectId: mongoose.Types.ObjectId | string) {
  const subj = await Subject.findById(subjectId);
  if (!subj) return;
  const count = await Program.countDocuments({
    $or: [
      { subjectId: subj._id },
      { subjectIds: subj._id },
      { _id: { $in: subj.programIds || [] } },
      { subject: new RegExp(`^${subj.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") },
    ],
  });
  subj.programsCount = count;
  await subj.save();
}

async function syncProgramRelations(
  programDoc: any,
  rawBody: Record<string, any>,
  previousSubjectIds: string[] = [],
  previousInstructorIds: string[] = []
) {
  const programId = programDoc._id;

  // 1. Resolve Subject connection(s)
  const explicitlyClearedSubject =
    rawBody.subjectId === "" ||
    rawBody.subjectId === "none" ||
    rawBody.subject === "none";

  let nextSubjectIds = explicitlyClearedSubject
    ? []
    : toObjectIdStrings(rawBody.subjectIds);
  const singleSubjId = explicitlyClearedSubject
    ? ""
    : toObjectIdStrings(rawBody.subjectId)[0];
  if (singleSubjId && !nextSubjectIds.includes(singleSubjId)) {
    nextSubjectIds = [singleSubjId, ...nextSubjectIds];
  }

  if (
    !explicitlyClearedSubject &&
    nextSubjectIds.length === 0 &&
    programDoc.subject &&
    programDoc.subject !== "General"
  ) {
    const escaped = String(programDoc.subject).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const matchedSubj = await Subject.findOne({
      name: new RegExp(`^${escaped}$`, "i"),
    });
    if (matchedSubj) {
      nextSubjectIds = [String(matchedSubj._id)];
    }
  }

  if (nextSubjectIds.length > 0) {
    const primarySubj = await Subject.findById(nextSubjectIds[0]);
    programDoc.subjectId = nextSubjectIds[0];
    programDoc.subjectIds = nextSubjectIds;
    if (primarySubj && (!rawBody.subject || rawBody.subjectId)) {
      programDoc.subject = primarySubj.name;
      programDoc.curriculum = primarySubj.name;
    }

    await Subject.updateMany(
      { _id: { $in: nextSubjectIds } },
      { $addToSet: { programIds: programId } }
    );
  } else if (explicitlyClearedSubject) {
    programDoc.subjectId = null;
    programDoc.subjectIds = [];
  }

  const removedSubjectIds = previousSubjectIds.filter(
    (id) => !nextSubjectIds.includes(id)
  );
  if (removedSubjectIds.length > 0) {
    await Subject.updateMany(
      { _id: { $in: removedSubjectIds } },
      { $pull: { programIds: programId } }
    );
  }

  const touchedSubjects = Array.from(new Set([...nextSubjectIds, ...removedSubjectIds]));
  await Promise.all(touchedSubjects.map((sid) => syncSubjectProgramCount(sid)));

  // 2. Sync Instructor / Tutor connections if provided
  if (rawBody.instructorIds !== undefined || rawBody.tutorId !== undefined) {
    let nextInstructorIds = toObjectIdStrings(
      rawBody.instructorIds !== undefined ? rawBody.instructorIds : programDoc.instructorIds
    );
    const singleTutorId = toObjectIdStrings(rawBody.tutorId)[0];
    if (singleTutorId && !nextInstructorIds.includes(singleTutorId)) {
      nextInstructorIds = [singleTutorId, ...nextInstructorIds];
    }

    programDoc.instructorIds = nextInstructorIds;

    if (nextInstructorIds.length > 0) {
      const leadTutor = await Tutor.findById(nextInstructorIds[0]);
      if (leadTutor) {
        programDoc.tutorId = leadTutor._id;
        programDoc.tutorName = leadTutor.name;
        programDoc.tutorRole = leadTutor.title || leadTutor.role || "Academic Mentor";
        programDoc.tutorAvatar = leadTutor.avatar || "";
      }

      await Tutor.updateMany(
        { _id: { $in: nextInstructorIds } },
        { $addToSet: { programIds: programId } }
      );

      const connectedTutors = await Tutor.find({ _id: { $in: nextInstructorIds } });
      const tutorEmails = connectedTutors.map((t) => t.email).filter(Boolean);
      if (tutorEmails.length > 0) {
        await User.updateMany(
          { email: { $in: tutorEmails } },
          { $addToSet: { assignedCourses: programId } }
        );
      }
    } else if (rawBody.instructorIds !== undefined) {
      programDoc.tutorId = undefined;
    }

    const removedInstructors = previousInstructorIds.filter(
      (id) => !nextInstructorIds.includes(id)
    );
    if (removedInstructors.length > 0) {
      await Tutor.updateMany(
        { _id: { $in: removedInstructors } },
        { $pull: { programIds: programId } }
      );
      const removedTutors = await Tutor.find({ _id: { $in: removedInstructors } });
      const removedEmails = removedTutors.map((t) => t.email).filter(Boolean);
      if (removedEmails.length > 0) {
        await User.updateMany(
          { email: { $in: removedEmails } },
          { $pull: { assignedCourses: programId } }
        );
      }
    }
  }

  await programDoc.save();
}

export const getPrograms = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { subject, subjectId, curriculum, level, gradeLevel, status, search, all } = req.query;
    const query: any = {};

    if (all !== "true") {
      query.isActive = { $ne: false };
      query.status = { $nin: ["draft", "archived"] };
    } else if (status && status !== "all") {
      query.status = status;
    }

    if (subjectId && mongoose.Types.ObjectId.isValid(String(subjectId))) {
      const sid = new mongoose.Types.ObjectId(String(subjectId));
      query.$and = [
        ...(query.$and || []),
        { $or: [{ subjectId: sid }, { subjectIds: sid }] },
      ];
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

    const programs = await Program.find(query).sort({ createdAt: -1 }).lean();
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
    const normalized = normalizeProgramInput(req.body, false);
    let baseSlug =
      (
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
    await syncProgramRelations(newProgram, req.body);

    await logActivity({
      req,
      event: "Program created",
      record: newProgram.title,
      category: "Program",
      result: "Created",
      details: `Created program "${newProgram.title}" (${newProgram.gradeLevel || "General"}).`,
    });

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

    const prevSubjectIds = Array.from(
      new Set([
        ...toObjectIdStrings(existing.subjectIds),
        ...toObjectIdStrings(existing.subjectId),
      ])
    );
    const prevInstructorIds = Array.from(
      new Set([
        ...toObjectIdStrings(existing.instructorIds),
        ...toObjectIdStrings(existing.tutorId),
      ])
    );

    const normalized = normalizeProgramInput(
      {
        ...existing.toObject(),
        ...req.body,
      },
      true
    );

    const updated = await Program.findByIdAndUpdate(req.params.id, normalized, {
      new: true,
    });

    if (updated) {
      await syncProgramRelations(updated, req.body, prevSubjectIds, prevInstructorIds);
      await syncEnrollmentProgressAndCertificates(updated);
      await logActivity({
        req,
        event: "Program updated",
        record: updated.title,
        category: "Program",
        result: "Updated",
        details: `Updated program "${updated.title}" (status: ${updated.status || "active"}).`,
      });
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
      const notFoundErr: any = new Error("Program not found");
      notFoundErr.status = 404;
      return next(notFoundErr);
    }

    await Subject.updateMany(
      { programIds: deleted._id },
      { $pull: { programIds: deleted._id } }
    );
    await Tutor.updateMany(
      { programIds: deleted._id },
      { $pull: { programIds: deleted._id } }
    );
    await User.updateMany(
      { assignedCourses: deleted._id },
      { $pull: { assignedCourses: deleted._id } }
    );

    await logActivity({
      req,
      event: "Program deleted",
      record: deleted.title,
      category: "Program",
      result: "Deleted",
      details: `Deleted program "${deleted.title}".`,
    });

    return fMs(res, "Program deleted successfully", deleted);
  } catch (err) {
    next(err);
  }
};

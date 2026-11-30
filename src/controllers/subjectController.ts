import { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";
const { fMs } = require("../utils/helper");
import Subject from "../models/subject";
import Program from "../models/program";
import Tutor from "../models/tutor";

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

async function computeProgramsCountForSubject(subjectDoc: any): Promise<number> {
  const escaped = String(subjectDoc.name || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const orFilters: any[] = [
    { subjectId: subjectDoc._id },
    { subjectIds: subjectDoc._id },
  ];
  if (Array.isArray(subjectDoc.programIds) && subjectDoc.programIds.length > 0) {
    orFilters.push({ _id: { $in: subjectDoc.programIds } });
  }
  if (escaped) {
    orFilters.push({ subject: new RegExp(`^${escaped}$`, "i") });
  }
  return Program.countDocuments({ $or: orFilters });
}

async function syncSubjectProgramLinks(
  subjectDoc: any,
  rawBody: Record<string, any>,
  previousProgramIds: string[] = []
) {
  if (rawBody.programIds === undefined && rawBody.programId === undefined) {
    subjectDoc.programsCount = await computeProgramsCountForSubject(subjectDoc);
    await subjectDoc.save();
    return;
  }

  let nextProgramIds = toObjectIdStrings(rawBody.programIds);
  const singleProgId = toObjectIdStrings(rawBody.programId)[0];
  if (singleProgId && !nextProgramIds.includes(singleProgId)) {
    nextProgramIds = [singleProgId, ...nextProgramIds];
  }

  subjectDoc.programIds = nextProgramIds;
  subjectDoc.programId = nextProgramIds[0] || null;

  if (nextProgramIds.length > 0) {
    await Program.updateMany(
      { _id: { $in: nextProgramIds } },
      {
        $set: {
          subjectId: subjectDoc._id,
          subject: subjectDoc.name,
          curriculum: subjectDoc.name,
        },
        $addToSet: { subjectIds: subjectDoc._id },
      }
    );
  }

  const removedProgramIds = previousProgramIds.filter(
    (id) => !nextProgramIds.includes(id)
  );
  if (removedProgramIds.length > 0) {
    await Program.updateMany(
      { _id: { $in: removedProgramIds } },
      { $pull: { subjectIds: subjectDoc._id } }
    );
    await Program.updateMany(
      { _id: { $in: removedProgramIds }, subjectId: subjectDoc._id },
      { $set: { subjectId: null } }
    );
  }

  subjectDoc.programsCount = await computeProgramsCountForSubject(subjectDoc);
  await subjectDoc.save();
}

export const getSubjects = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { category, status, programId } = req.query;
    const query: any = {};
    if (category && category !== "all") {
      query.category = new RegExp(`^${category}$`, "i");
    }
    if (status && status !== "all") {
      query.status = status;
    }
    if (programId && mongoose.Types.ObjectId.isValid(String(programId))) {
      const pid = new mongoose.Types.ObjectId(String(programId));
      query.$or = [{ programIds: pid }, { programId: pid }];
    }

    const subjects = await Subject.find(query).sort({ name: 1 });

    // Enrich accurate live program counts
    const enriched = await Promise.all(
      subjects.map(async (subj) => {
        const count = await computeProgramsCountForSubject(subj);
        const obj = subj.toObject();
        obj.programsCount = count;
        return obj;
      })
    );

    return fMs(res, "Subjects retrieved successfully", enriched);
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
      const escaped = id.replace(/-/g, "[\\s-]+");
      subject = await Subject.findOne({
        $or: [
          { code: id.toUpperCase() },
          { code: id.toLowerCase() },
          { name: new RegExp(`^${escaped}$`, "i") },
        ],
      });
    }

    if (!subject) {
      return next(new Error("Subject not found"));
    }

    const obj = subject.toObject();
    obj.programsCount = await computeProgramsCountForSubject(subject);
    return fMs(res, "Subject retrieved successfully", obj);
  } catch (err) {
    next(err);
  }
};

export const createSubject = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const payload = { ...req.body };
    const progIds = toObjectIdStrings(req.body.programIds ?? req.body.programId);
    payload.programIds = progIds;
    payload.programId = progIds[0] || null;

    const newSubject = await new Subject(payload).save();
    await syncSubjectProgramLinks(newSubject, req.body);

    return fMs(res, "Subject created successfully", newSubject, 201);
  } catch (err) {
    next(err);
  }
};

export const updateSubject = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const existing = await Subject.findById(req.params.id);
    if (!existing) {
      return next(new Error("Subject not found"));
    }

    const prevProgIds = Array.from(
      new Set([
        ...toObjectIdStrings(existing.programIds),
        ...toObjectIdStrings(existing.programId),
      ])
    );

    const updatePayload = { ...req.body };
    if (req.body.programIds !== undefined || req.body.programId !== undefined) {
      const progIds = toObjectIdStrings(req.body.programIds ?? req.body.programId);
      updatePayload.programIds = progIds;
      updatePayload.programId = progIds[0] || null;
    }

    const updated = await Subject.findByIdAndUpdate(req.params.id, updatePayload, {
      new: true,
    });
    if (!updated) {
      return next(new Error("Subject not found"));
    }

    await syncSubjectProgramLinks(updated, req.body, prevProgIds);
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

    await Program.updateMany(
      { subjectIds: deleted._id },
      { $pull: { subjectIds: deleted._id } }
    );
    await Program.updateMany(
      { subjectId: deleted._id },
      { $set: { subjectId: null } }
    );
    await Tutor.updateMany(
      { subjectIds: deleted._id },
      { $pull: { subjectIds: deleted._id } }
    );

    return fMs(res, "Subject deleted successfully", deleted);
  } catch (err) {
    next(err);
  }
};

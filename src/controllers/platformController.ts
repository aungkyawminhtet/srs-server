import { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";
const { fMs } = require("../utils/helper");
import PlatformPost from "../models/platformPost";
import SiteContact from "../models/siteContact";
import { logActivity } from "../utils/activityLogger";

function makeSlug(title: string): string {
  const base = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base || `post-${Date.now()}`;
}

export const getPlatformPosts = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { type, published, search } = req.query;
    const filter: Record<string, any> = {};

    if (
      type === "activity" ||
      type === "achievement" ||
      type === "resource"
    ) {
      filter.type = type;
    }
    if (published === "true") {
      filter.isPublished = true;
    }
    if (search && String(search).trim()) {
      const q = String(search).trim();
      filter.$or = [
        { title: { $regex: q, $options: "i" } },
        { category: { $regex: q, $options: "i" } },
        { summary: { $regex: q, $options: "i" } },
      ];
    }

    const posts = await PlatformPost.find(filter)
      .sort({ createdAt: -1 })
      .select("-__v")
      .lean();

    return fMs(res, "Platform posts retrieved successfully", posts);
  } catch (err) {
    next(err);
  }
};

export const getPlatformPostByIdOrSlug = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { idOrSlug } = req.params;
    let post = null;
    if (mongoose.Types.ObjectId.isValid(idOrSlug)) {
      post = await PlatformPost.findById(idOrSlug).select("-__v");
    }
    if (!post) {
      post = await PlatformPost.findOne({ slug: idOrSlug }).select("-__v");
    }
    if (!post) {
      const err: any = new Error("Post not found");
      err.status = 404;
      return next(err);
    }
    return fMs(res, "Post retrieved successfully", post);
  } catch (err) {
    next(err);
  }
};

export const createPlatformPost = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const {
      type,
      title,
      category,
      summary,
      content,
      imageUrl,
      eventDate,
      metricBadge,
      externalUrl,
      isPublished,
    } = req.body;

    if (!title || !String(title).trim()) {
      const err: any = new Error("Title is required");
      err.status = 400;
      return next(err);
    }
    if (!["activity", "achievement", "resource"].includes(type)) {
      const err: any = new Error("Valid type (activity, achievement, resource) is required");
      err.status = 400;
      return next(err);
    }

    let slug = makeSlug(String(title));
    const existingSlug = await PlatformPost.findOne({ slug });
    if (existingSlug) {
      slug = `${slug}-${Date.now().toString().slice(-4)}`;
    }

    const created = await new PlatformPost({
      type,
      title: String(title).trim(),
      slug,
      category: String(category || "General").trim(),
      summary: String(summary || "").trim(),
      content: String(content || "").trim(),
      imageUrl: String(imageUrl || "").trim(),
      eventDate: String(eventDate || "").trim(),
      metricBadge: String(metricBadge || "").trim(),
      externalUrl: String(externalUrl || "").trim(),
      isPublished: isPublished !== false,
    }).save();

    await logActivity({
      req,
      event: `Created ${type}`,
      record: created.title,
      category: "Program",
      result: "Created",
      details: `Added ${type} "${created.title}" (${created.category}).`,
    });

    return fMs(res, "Post created successfully", created, 201);
  } catch (err) {
    next(err);
  }
};

export const updatePlatformPost = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const updateData: Record<string, any> = {};
    const fields = [
      "type",
      "title",
      "category",
      "summary",
      "content",
      "imageUrl",
      "eventDate",
      "metricBadge",
      "externalUrl",
      "isPublished",
    ];
    for (const f of fields) {
      if (req.body[f] !== undefined) {
        updateData[f] =
          typeof req.body[f] === "string" ? req.body[f].trim() : req.body[f];
      }
    }

    const updated = await PlatformPost.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    ).select("-__v");

    if (!updated) {
      const err: any = new Error("Post not found");
      err.status = 404;
      return next(err);
    }

    await logActivity({
      req,
      event: `Updated ${updated.type}`,
      record: updated.title,
      category: "Program",
      result: "Updated",
      details: `Updated ${updated.type} "${updated.title}" (published: ${updated.isPublished}).`,
    });

    return fMs(res, "Post updated successfully", updated);
  } catch (err) {
    next(err);
  }
};

export const deletePlatformPost = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const deleted = await PlatformPost.findByIdAndDelete(req.params.id);
    if (!deleted) {
      const err: any = new Error("Post not found");
      err.status = 404;
      return next(err);
    }

    await logActivity({
      req,
      event: `Deleted ${deleted.type}`,
      record: deleted.title,
      category: "Program",
      result: "Deleted",
      details: `Deleted ${deleted.type} "${deleted.title}".`,
    });

    return fMs(res, "Post deleted successfully", { _id: deleted._id });
  } catch (err) {
    next(err);
  }
};

export const getSiteContact = async (
  _req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    let contact = await SiteContact.findOne({ key: "primary" }).select("-__v");
    if (!contact) {
      contact = await new SiteContact({ key: "primary" }).save();
    } else {
      let dirty = false;
      if (contact.email === "support@funandlearn.com") {
        contact.email = "support@technoversemyanmar.com";
        dirty = true;
      }
      if (contact.phone === "+95 9 123 456 789" || !contact.phone) {
        contact.phone = "09953324555";
        dirty = true;
      }
      if (!contact.facebookUrl) {
        contact.facebookUrl = "https://www.facebook.com/Technoverse.myanmar?mibextid=ZbWKwL";
        dirty = true;
      }
      if (!contact.telegramUrl) {
        contact.telegramUrl = "https://t.me/+hwJ3Vwwk9mJhYjhl";
        dirty = true;
      }
      if (!contact.youtubeUrl) {
        contact.youtubeUrl = "https://www.youtube.com/@technoversemyanmar7623";
        dirty = true;
      }
      if (!contact.tiktokUrl) {
        contact.tiktokUrl = "https://www.tiktok.com/@technoverse.myanm?_t=ZS-8y4QhpJtnIG&_r=1";
        dirty = true;
      }
      if (dirty) {
        await contact.save();
      }
    }
    return fMs(res, "Contact info retrieved successfully", contact);
  } catch (err) {
    next(err);
  }
};

export const updateSiteContact = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const updateData: Record<string, any> = {};
    const fields = [
      "email",
      "phone",
      "address",
      "officeHours",
      "facebookUrl",
      "telegramUrl",
      "youtubeUrl",
      "tiktokUrl",
      "note",
    ];
    for (const f of fields) {
      if (req.body[f] !== undefined) {
        updateData[f] = String(req.body[f]).trim();
      }
    }

    const updated = await SiteContact.findOneAndUpdate(
      { key: "primary" },
      { $set: updateData },
      { new: true, upsert: true, runValidators: true }
    ).select("-__v");

    await logActivity({
      req,
      event: "Platform contact info updated",
      record: updated.email || "Primary Contact",
      category: "Program",
      result: "Updated",
      details: `Updated public contact info (${updated.email}, ${updated.phone}).`,
    });

    return fMs(res, "Contact info updated successfully", updated);
  } catch (err) {
    next(err);
  }
};

import mongoose, { Schema, Document } from "mongoose";

export type PlatformPostType = "activity" | "achievement" | "resource";

export interface IPlatformPost extends Document {
  type: PlatformPostType;
  title: string;
  slug: string;
  category: string;
  summary: string;
  content: string;
  imageUrl?: string;
  eventDate?: string;
  metricBadge?: string;
  externalUrl?: string;
  isPublished: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const PlatformPostSchema: Schema = new Schema(
  {
    type: {
      type: String,
      enum: ["activity", "achievement", "resource"],
      required: true,
      index: true,
    },
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, trim: true },
    category: { type: String, default: "General", trim: true },
    summary: { type: String, default: "", trim: true },
    content: { type: String, default: "", trim: true },
    imageUrl: { type: String, default: "", trim: true },
    eventDate: { type: String, default: "", trim: true },
    metricBadge: { type: String, default: "", trim: true },
    externalUrl: { type: String, default: "", trim: true },
    isPublished: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

export default mongoose.models.PlatformPost ||
  mongoose.model<IPlatformPost>("PlatformPost", PlatformPostSchema);

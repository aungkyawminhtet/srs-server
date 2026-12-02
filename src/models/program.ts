import mongoose, { Schema, Document } from "mongoose";

export interface IProgram extends Document {
  title: string;
  slug: string;
  subject: string;
  subjectId?: mongoose.Types.ObjectId;
  subjectIds?: mongoose.Types.ObjectId[];
  curriculum?: string;
  category: string;
  gradeLevel?: string;
  level: string;
  format?: string;
  description: string;
  headline?: string;
  overview?: string;
  thumbnail?: string;
  iconName?: string;
  tutorName: string;
  tutorRole: string;
  tutorAvatar?: string;
  tutorId?: mongoose.Types.ObjectId;
  instructorIds?: mongoose.Types.ObjectId[];
  lessonsCount: number;
  price: number;
  tuitionFee?: number;
  priceCurrency: string;
  currency?: string;
  priceText?: string;
  duration?: string;
  scheduleOptions?: string;
  features: string[];
  syllabus?: Array<{
    moduleNumber?: number;
    title: string;
    desc?: string;
    description?: string;
    hours?: number;
    topics?: string[];
    status?: "pending" | "in_progress" | "completed";
  }>;
  progress?: number;
  status: "active" | "draft" | "archived";
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const programSchema = new Schema<IProgram>(
  {
    title: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    subject: { type: String, default: "General" },
    subjectId: { type: Schema.Types.ObjectId, ref: "Subject", default: null },
    subjectIds: [{ type: Schema.Types.ObjectId, ref: "Subject" }],
    curriculum: { type: String, default: "General" },
    category: { type: String, default: "Academic" },
    gradeLevel: { type: String, default: "All Levels" },
    level: { type: String, default: "All Levels" },
    format: { type: String, default: "One-to-one" },
    description: { type: String, default: "" },
    headline: { type: String, default: "" },
    overview: { type: String, default: "" },
    thumbnail: { type: String, default: "" },
    iconName: { type: String, default: "BookOpen" },
    tutorName: { type: String, default: "Academic Faculty" },
    tutorRole: { type: String, default: "Lead Academic Advisor" },
    tutorAvatar: { type: String, default: "" },
    tutorId: { type: Schema.Types.ObjectId, ref: "Tutor" },
    instructorIds: [{ type: Schema.Types.ObjectId, ref: "Tutor" }],
    lessonsCount: { type: Number, default: 8 },
    price: { type: Number, default: 240 },
    tuitionFee: { type: Number, default: 240 },
    priceCurrency: { type: String, default: "USD" },
    currency: { type: String, default: "USD" },
    priceText: { type: String, default: "$240/month" },
    duration: { type: String, default: "60 min" },
    scheduleOptions: { type: String, default: "Flexible weekday & weekend slots" },
    features: [{ type: String }],
    syllabus: [
      {
        moduleNumber: { type: Number },
        title: { type: String },
        desc: { type: String },
        description: { type: String },
        hours: { type: Number },
        topics: [{ type: String }],
        status: {
          type: String,
          enum: ["pending", "in_progress", "completed"],
          default: "pending",
        },
      },
    ],
    progress: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ["active", "draft", "archived"],
      default: "active",
    },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const Program = mongoose.models.Program || mongoose.model<IProgram>("Program", programSchema);
export default Program;

import mongoose, { Schema, Document } from "mongoose";

export interface IProgram extends Document {
  title: string;
  slug: string;
  subject: string;
  category: string;
  description: string;
  tutorName: string;
  tutorRole: string;
  tutorAvatar?: string;
  tutorId?: mongoose.Types.ObjectId;
  lessonsCount: number;
  price: number;
  priceCurrency: string;
  level: string;
  features: string[];
  syllabus?: Array<{ title: string; desc: string }>;
  progress?: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const programSchema = new Schema<IProgram>(
  {
    title: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    subject: { type: String, required: true },
    category: { type: String, default: "Academic" },
    description: { type: String, required: true },
    tutorName: { type: String, required: true },
    tutorRole: { type: String, default: "Lead Academic Advisor" },
    tutorAvatar: { type: String, default: "" },
    tutorId: { type: Schema.Types.ObjectId, ref: "Tutor" },
    lessonsCount: { type: Number, default: 8 },
    price: { type: Number, default: 120000 },
    priceCurrency: { type: String, default: "MMK" },
    level: { type: String, default: "All Levels" },
    features: [{ type: String }],
    syllabus: [
      {
        title: { type: String },
        desc: { type: String },
      },
    ],
    progress: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const Program = mongoose.models.Program || mongoose.model<IProgram>("Program", programSchema);
export default Program;

import mongoose, { Schema, Document } from "mongoose";

export interface ISubject extends Document {
  name: string;
  code: string;
  description: string;
  category: string;
  icon?: string;
  color?: string;
  programsCount?: number;
  createdAt: Date;
  updatedAt: Date;
}

const subjectSchema = new Schema<ISubject>(
  {
    name: { type: String, required: true },
    code: { type: String, required: true, unique: true },
    description: { type: String, required: true },
    category: { type: String, default: "General" },
    icon: { type: String, default: "BookOpen" },
    color: { type: String, default: "#0A5C4C" },
    programsCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

const Subject = mongoose.models.Subject || mongoose.model<ISubject>("Subject", subjectSchema);
export default Subject;

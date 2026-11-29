import mongoose, { Schema, Document } from "mongoose";

export interface ISubject extends Document {
  name: string;
  code: string;
  description: string;
  category: string;
  icon?: string;
  color?: string;
  gradeLevel?: string;
  status: "active" | "archived";
  programsCount?: number;
  createdAt: Date;
  updatedAt: Date;
}

const subjectSchema = new Schema<ISubject>(
  {
    name: { type: String, required: true },
    code: { type: String, required: true, unique: true },
    description: { type: String, required: true },
    category: { type: String, default: "STEM" },
    icon: { type: String, default: "BookOpen" },
    color: { type: String, default: "#0A5C4C" },
    gradeLevel: { type: String, default: "Grades K-12" },
    status: { type: String, enum: ["active", "archived"], default: "active" },
    programsCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

const Subject = mongoose.models.Subject || mongoose.model<ISubject>("Subject", subjectSchema);
export default Subject;

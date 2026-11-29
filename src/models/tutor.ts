import mongoose, { Schema, Document } from "mongoose";

export interface ITutor extends Document {
  name: string;
  email: string;
  phone?: string;
  subject: string;
  specialization: string[];
  title: string;
  role: string;
  education?: string;
  languages: string[];
  gradeRange?: string;
  bio: string;
  avatar?: string;
  rating: number;
  experienceYears: number;
  hourlyRate?: number;
  activeStudents: number;
  availability: string[];
  status: "active" | "inactive";
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const tutorSchema = new Schema<ITutor>(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    phone: { type: String, default: "" },
    subject: { type: String, default: "Academic Mentoring" },
    specialization: [{ type: String }],
    title: { type: String, default: "Academic Mentor & Advisor" },
    role: { type: String, default: "Academic Mentor & Advisor" },
    education: { type: String, default: "Certified Academic Instructor" },
    languages: { type: [String], default: ["English"] },
    gradeRange: { type: String, default: "Grades 6–12" },
    bio: { type: String, default: "Dedicated academic mentor committed to student growth." },
    avatar: { type: String, default: "" },
    rating: { type: Number, default: 4.9 },
    experienceYears: { type: Number, default: 5 },
    hourlyRate: { type: Number, default: 45 },
    activeStudents: { type: Number, default: 0 },
    availability: [{ type: String }],
    status: { type: String, enum: ["active", "inactive"], default: "active" },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const Tutor = mongoose.models.Tutor || mongoose.model<ITutor>("Tutor", tutorSchema);
export default Tutor;

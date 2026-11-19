import mongoose, { Schema, Document } from "mongoose";

export interface ITutor extends Document {
  name: string;
  email: string;
  phone?: string;
  subject: string;
  role: string;
  bio: string;
  avatar?: string;
  rating: number;
  experienceYears: number;
  activeStudents: number;
  availability: string[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const tutorSchema = new Schema<ITutor>(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    phone: { type: String, default: "" },
    subject: { type: String, required: true },
    role: { type: String, default: "Academic Mentor & Advisor" },
    bio: { type: String, required: true },
    avatar: { type: String, default: "" },
    rating: { type: Number, default: 4.9 },
    experienceYears: { type: Number, default: 5 },
    activeStudents: { type: Number, default: 12 },
    availability: [{ type: String }],
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const Tutor = mongoose.models.Tutor || mongoose.model<ITutor>("Tutor", tutorSchema);
export default Tutor;

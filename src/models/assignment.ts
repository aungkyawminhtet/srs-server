import mongoose, { Schema, Document } from "mongoose";

export interface IAssignmentSubmission {
  _id?: mongoose.Types.ObjectId;
  studentId?: mongoose.Types.ObjectId;
  studentName: string;
  studentEmail?: string;
  reportLink?: string;
  reportFileUrl?: string;
  notes?: string;
  submittedAt: Date;
  gradedAt?: Date;
  status: "submitted" | "reviewed";
  score?: string;
  feedback?: string;
}

export interface IAssignment extends Document {
  title: string;
  topic?: string;
  course: string;
  courseTitle: string;
  courseId?: string;
  programId?: mongoose.Types.ObjectId;
  description: string;
  referenceUrl?: string;
  attachmentUrl?: string;
  attachmentName?: string;
  maxPoints: number;
  advisorName: string;
  dueDate: string;
  dueDateTime: Date;
  meta: string;
  status: "assigned" | "missing" | "done" | "pending" | "submitted" | "graded" | "late";
  grade?: string;
  feedback?: string;
  isCloseDeadline?: boolean;
  deadlineWarning?: string;
  submissions: IAssignmentSubmission[];
  createdAt: Date;
  updatedAt: Date;
}

const assignmentSchema = new Schema<IAssignment>(
  {
    title: { type: String, required: true },
    topic: { type: String, default: "Homework" },
    course: { type: String, default: "General Course" },
    courseTitle: { type: String, default: "General Course" },
    courseId: { type: String, default: "" },
    programId: { type: Schema.Types.ObjectId, ref: "Program" },
    description: { type: String, default: "" },
    referenceUrl: { type: String, default: "" },
    attachmentUrl: { type: String, default: "" },
    attachmentName: { type: String, default: "" },
    maxPoints: { type: Number, default: 100 },
    advisorName: { type: String, default: "Academic Instructor" },
    dueDate: { type: String, required: true },
    dueDateTime: { type: Date, default: Date.now },
    meta: { type: String, default: "Coursework assignment" },
    status: {
      type: String,
      enum: ["assigned", "missing", "done", "pending", "submitted", "graded", "late"],
      default: "assigned",
    },
    grade: { type: String, default: "" },
    feedback: { type: String, default: "" },
    isCloseDeadline: { type: Boolean, default: false },
    deadlineWarning: { type: String, default: "" },
    submissions: [
      {
        studentId: { type: Schema.Types.ObjectId, ref: "User" },
        studentName: { type: String },
        studentEmail: { type: String, default: "" },
        reportLink: { type: String },
        reportFileUrl: { type: String },
        notes: { type: String },
        submittedAt: { type: Date, default: Date.now },
        gradedAt: { type: Date },
        status: { type: String, enum: ["submitted", "reviewed"], default: "submitted" },
        score: { type: String, default: "" },
        feedback: { type: String, default: "" },
      },
    ],
  },
  { timestamps: true }
);

const Assignment =
  mongoose.models.Assignment || mongoose.model<IAssignment>("Assignment", assignmentSchema);
export default Assignment;

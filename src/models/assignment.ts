import mongoose, { Schema, Document } from "mongoose";

export interface IAssignmentSubmission {
  studentId: mongoose.Types.ObjectId;
  studentName: string;
  reportLink?: string;
  reportFileUrl?: string; // base64 or file URL
  notes?: string;
  submittedAt: Date;
  status: "submitted" | "reviewed";
  score?: string;
  feedback?: string;
}

export interface IAssignment extends Document {
  title: string;
  course: string;
  programId?: mongoose.Types.ObjectId;
  advisorName: string;
  dueDate: string;
  dueDateTime: Date;
  meta: string;
  status: "assigned" | "missing" | "done";
  isCloseDeadline?: boolean;
  deadlineWarning?: string;
  submissions: IAssignmentSubmission[];
  createdAt: Date;
  updatedAt: Date;
}

const assignmentSchema = new Schema<IAssignment>(
  {
    title: { type: String, required: true },
    course: { type: String, required: true },
    programId: { type: Schema.Types.ObjectId, ref: "Program" },
    advisorName: { type: String, default: "Lin Chen" },
    dueDate: { type: String, required: true },
    dueDateTime: { type: Date, default: Date.now },
    meta: { type: String, default: "8 questions · ~15 mins" },
    status: {
      type: String,
      enum: ["assigned", "missing", "done"],
      default: "assigned",
    },
    isCloseDeadline: { type: Boolean, default: false },
    deadlineWarning: { type: String, default: "" },
    submissions: [
      {
        studentId: { type: Schema.Types.ObjectId, ref: "User" },
        studentName: { type: String },
        reportLink: { type: String },
        reportFileUrl: { type: String },
        notes: { type: String },
        submittedAt: { type: Date, default: Date.now },
        status: { type: String, enum: ["submitted", "reviewed"], default: "submitted" },
        score: { type: String },
        feedback: { type: String },
      },
    ],
  },
  { timestamps: true }
);

const Assignment = mongoose.models.Assignment || mongoose.model<IAssignment>("Assignment", assignmentSchema);
export default Assignment;

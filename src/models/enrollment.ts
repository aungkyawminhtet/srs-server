import mongoose, { Schema, Document } from "mongoose";

export interface IEnrollment extends Document {
  studentId: mongoose.Types.ObjectId;
  studentName: string;
  studentEmail: string;
  programId: mongoose.Types.ObjectId;
  programTitle: string;
  className?: string;
  level?: string;
  section?: string;
  fbMessengerName?: string;
  codingExperience?: string;
  advisorName: string;
  advisorAvatar?: string;
  amount: number;
  paymentMethod: string;
  paymentName: string;
  paymentDate: Date;
  receiptImage: string;
  status: "pending" | "approved" | "rejected";
  invoiceNumber: string;
  progress: number;
  completedLessons: number;
  totalLessons: number;
  certificateCode?: string;
  certificateIssuedAt?: Date;
  todos: Array<{
    id: string;
    title: string;
    done: boolean;
    dueDate: string;
  }>;
  createdAt: Date;
  updatedAt: Date;
}

const enrollmentSchema = new Schema<IEnrollment>(
  {
    studentId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    studentName: { type: String, required: true },
    studentEmail: { type: String, required: true },
    programId: { type: Schema.Types.ObjectId, ref: "Program", required: true },
    programTitle: { type: String, required: true },
    className: { type: String, default: "" },
    level: { type: String, default: "" },
    section: { type: String, default: "" },
    fbMessengerName: { type: String, default: "" },
    codingExperience: { type: String, default: "" },
    advisorName: { type: String, default: "Lin Chen" },
    advisorAvatar: { type: String, default: "" },
    amount: { type: Number, required: true },
    paymentMethod: { type: String, required: true },
    paymentName: { type: String, required: true },
    paymentDate: { type: Date, default: Date.now },
    receiptImage: { type: String, required: true },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },
    invoiceNumber: { type: String, unique: true },
    progress: { type: Number, default: 0 },
    completedLessons: { type: Number, default: 0 },
    totalLessons: { type: Number, default: 8 },
    certificateCode: { type: String, default: "" },
    certificateIssuedAt: { type: Date, default: null },
    todos: [
      {
        id: { type: String },
        title: { type: String },
        done: { type: Boolean, default: false },
        dueDate: { type: String },
      },
    ],
  },
  { timestamps: true }
);

enrollmentSchema.pre("save", async function (next) {
  if (this.isNew && !this.invoiceNumber) {
    const randomHex = Math.floor(1000 + Math.random() * 9000);
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    this.invoiceNumber = `INV-${dateStr}-${randomHex}`;
  }
  next();
});

const Enrollment = mongoose.models.Enrollment || mongoose.model<IEnrollment>("Enrollment", enrollmentSchema);
export default Enrollment;

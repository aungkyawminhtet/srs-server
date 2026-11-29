import mongoose, { Schema, Document } from "mongoose";

export type UserRoleType =
  | "student"
  | "admin"
  | "coordinator"
  | "finance_manager"
  | "content_manager"
  | "tutor"
  | "instructor";

export interface IUser extends Document {
  name: string;
  email: string;
  phone?: string;
  password: string;
  role: UserRoleType;
  status?: "active" | "suspended";
  studentId?: string;
  grade?: string;
  avatar?: string;
  enrolledCourses?: mongoose.Types.ObjectId[];
  assignedCourses?: mongoose.Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

export async function generateNextStudentId(): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `STU-${year}-`;
  const UserModel = mongoose.models.User || mongoose.model("User");
  const latest = await UserModel.findOne({
    studentId: { $regex: `^${prefix}\\d+$` },
  })
    .sort({ studentId: -1 })
    .select("studentId")
    .lean<{ studentId?: string }>();

  let nextNum = 1;
  if (latest?.studentId) {
    const numPart = parseInt(latest.studentId.replace(prefix, ""), 10);
    if (!Number.isNaN(numPart)) {
      nextNum = numPart + 1;
    }
  } else {
    const count = await UserModel.countDocuments({ role: "student" });
    nextNum = count + 1;
  }

  return `${prefix}${String(nextNum).padStart(4, "0")}`;
}

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, default: "" },
    password: { type: String, required: true },
    role: {
      type: String,
      enum: [
        "student",
        "admin",
        "coordinator",
        "finance_manager",
        "content_manager",
        "tutor",
        "instructor",
      ],
      default: "student",
    },
    status: {
      type: String,
      enum: ["active", "suspended"],
      default: "active",
    },
    studentId: { type: String, unique: true, sparse: true },
    grade: { type: String, default: "Grade 8" },
    avatar: { type: String, default: "" },
    enrolledCourses: [{ type: Schema.Types.ObjectId, ref: "Program" }],
    assignedCourses: [{ type: Schema.Types.ObjectId, ref: "Program" }],
  },
  {
    timestamps: true,
  }
);

// Pre-save hook to generate collision-safe Student ID if student
userSchema.pre("save", async function (next) {
  if (this.isNew && this.role === "student" && !this.studentId) {
    this.studentId = await generateNextStudentId();
  }
  next();
});

const User = mongoose.models.User || mongoose.model<IUser>("User", userSchema);
export default User;

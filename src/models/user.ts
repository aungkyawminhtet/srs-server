import mongoose, { Schema, Document } from "mongoose";

export interface IUser extends Document {
  name: string;
  email: string;
  phone?: string;
  password: string;
  role: "student" | "admin" | "tutor" | "instructor";
  studentId?: string;
  grade?: string;
  avatar?: string;
  enrolledCourses?: mongoose.Types.ObjectId[];
  assignedCourses?: mongoose.Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    phone: { type: String, default: "" },
    password: { type: String, required: true },
    role: {
      type: String,
      enum: ["student", "admin", "tutor", "instructor"],
      default: "student",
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

// Pre-save hook to generate Student ID if student
userSchema.pre("save", async function (next) {
  if (this.isNew && this.role === "student" && !this.studentId) {
    const count = await mongoose.model("User").countDocuments({ role: "student" });
    const year = new Date().getFullYear();
    const formattedCount = String(count + 1).padStart(4, "0");
    this.studentId = `STU-${year}-${formattedCount}`;
  }
  next();
});

const User = mongoose.models.User || mongoose.model<IUser>("User", userSchema);
export default User;

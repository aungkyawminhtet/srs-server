import mongoose, { Schema, Document } from "mongoose";

export interface ISchedule extends Document {
  courseCode: string;
  courseTitle: string;
  dayIndex: number; // 1 (Mon) to 7 (Sun)
  dayLabel: string;
  startTime: string; // "10:00"
  endTime: string;   // "11:50"
  startHour: number; // 10
  durationHours: number; // 1.83
  section: string;
  teachingType: "LECT" | "LAB" | "TUTORIAL";
  buildingRoom: string;
  tutorName?: string;
  tutorId?: mongoose.Types.ObjectId;
  programId?: mongoose.Types.ObjectId;
  status?: "scheduled" | "completed" | "cancelled";
  createdAt: Date;
  updatedAt: Date;
}

const scheduleSchema = new Schema<ISchedule>(
  {
    courseCode: { type: String, required: true },
    courseTitle: { type: String, required: true },
    dayIndex: { type: Number, required: true, min: 1, max: 7 },
    dayLabel: { type: String, default: "Mon" },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    startHour: { type: Number, required: true },
    durationHours: { type: Number, required: true, default: 1.5 },
    section: { type: String, default: "SEC-1" },
    teachingType: {
      type: String,
      enum: ["LECT", "LAB", "TUTORIAL"],
      default: "LECT",
    },
    buildingRoom: { type: String, default: "Online Classroom" },
    tutorName: { type: String, default: "Academic Mentor" },
    tutorId: { type: Schema.Types.ObjectId, ref: "Tutor", default: null },
    programId: { type: Schema.Types.ObjectId, ref: "Program", default: null },
    status: {
      type: String,
      enum: ["scheduled", "completed", "cancelled"],
      default: "scheduled",
    },
  },
  { timestamps: true }
);

const Schedule =
  mongoose.models.Schedule || mongoose.model<ISchedule>("Schedule", scheduleSchema);
export default Schedule;

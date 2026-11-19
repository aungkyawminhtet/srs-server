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
  teachingType: "LECT" | "LAB";
  buildingRoom: string;
  tutorName?: string;
  programId?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const scheduleSchema = new Schema<ISchedule>(
  {
    courseCode: { type: String, required: true },
    courseTitle: { type: String, required: true },
    dayIndex: { type: Number, required: true },
    dayLabel: { type: String, required: true },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    startHour: { type: Number, required: true },
    durationHours: { type: Number, required: true, default: 1.83 },
    section: { type: String, required: true },
    teachingType: { type: String, enum: ["LECT", "LAB"], required: true },
    buildingRoom: { type: String, required: true },
    tutorName: { type: String, default: "Lin Chen" },
    programId: { type: Schema.Types.ObjectId, ref: "Program" },
  },
  { timestamps: true }
);

const Schedule = mongoose.models.Schedule || mongoose.model<ISchedule>("Schedule", scheduleSchema);
export default Schedule;

import mongoose, { Schema, Document } from "mongoose";

export type ActivityCategory =
  | "Role"
  | "Payment"
  | "Consultation"
  | "User"
  | "Program"
  | "Subject"
  | "Tutor"
  | "Schedule";

export type ActivityResult =
  | "Approved"
  | "Completed"
  | "Created"
  | "Updated"
  | "Rejected"
  | "Deleted"
  | "Pending";

export interface IActivityLog extends Document {
  eventCode: string;
  event: string;
  record: string;
  actorId?: mongoose.Types.ObjectId;
  actorName: string;
  actorRole: string;
  category: ActivityCategory;
  result: ActivityResult;
  details: string;
  createdAt: Date;
  updatedAt: Date;
}

const ActivityLogSchema: Schema = new Schema(
  {
    eventCode: {
      type: String,
      unique: true,
      index: true,
      default: () =>
        `EVT-${Date.now().toString().slice(-6)}-${Math.floor(
          100 + Math.random() * 900
        )}`,
    },
    event: { type: String, required: true, trim: true },
    record: { type: String, required: true, trim: true },
    actorId: { type: Schema.Types.ObjectId, ref: "User" },
    actorName: { type: String, default: "System", trim: true },
    actorRole: { type: String, default: "system", trim: true },
    category: {
      type: String,
      enum: [
        "Role",
        "Payment",
        "Consultation",
        "User",
        "Program",
        "Subject",
        "Tutor",
        "Schedule",
      ],
      required: true,
    },
    result: {
      type: String,
      enum: [
        "Approved",
        "Completed",
        "Created",
        "Updated",
        "Rejected",
        "Deleted",
        "Pending",
      ],
      default: "Updated",
    },
    details: { type: String, default: "", trim: true },
  },
  { timestamps: true }
);

export default mongoose.models.ActivityLog ||
  mongoose.model<IActivityLog>("ActivityLog", ActivityLogSchema);

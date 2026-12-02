import mongoose, { Schema, Document } from "mongoose";

export interface IChatMessage extends Document {
  roomId: string;
  senderName: string;
  senderRole: "instructor" | "student" | "admin";
  senderEmail?: string;
  text: string;
  time: string;
  attachmentName?: string;
  readBy?: string[];
  createdAt: Date;
}

const ChatMessageSchema: Schema = new Schema(
  {
    roomId: { type: String, required: true, index: true, trim: true },
    senderName: { type: String, required: true, trim: true },
    senderRole: {
      type: String,
      enum: ["instructor", "student", "admin"],
      default: "student",
    },
    senderEmail: { type: String, default: "", lowercase: true, trim: true },
    text: { type: String, required: true, trim: true },
    time: { type: String, default: "" },
    attachmentName: { type: String, default: "" },
    readBy: [{ type: String, lowercase: true, trim: true }],
  },
  { timestamps: true }
);

export default mongoose.models.ChatMessage ||
  mongoose.model<IChatMessage>("ChatMessage", ChatMessageSchema);

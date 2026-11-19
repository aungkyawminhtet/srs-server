import mongoose, { Schema, Document } from "mongoose";

export interface ILibraryItem extends Document {
  title: string;
  type: "pdf" | "document" | "image" | "video";
  course: string;
  subject?: string;
  description: string;
  fileSize: string;
  fileUrl: string;
  isSavedByUser?: boolean;
  downloads: number;
  uploadedBy: string;
  createdAt: Date;
  updatedAt: Date;
}

const libraryItemSchema = new Schema<ILibraryItem>(
  {
    title: { type: String, required: true },
    type: {
      type: String,
      enum: ["pdf", "document", "image", "video"],
      default: "pdf",
    },
    course: { type: String, required: true },
    subject: { type: String, default: "General" },
    description: { type: String, default: "" },
    fileSize: { type: String, default: "1.2 MB" },
    fileUrl: { type: String, required: true },
    isSavedByUser: { type: Boolean, default: false },
    downloads: { type: Number, default: 0 },
    uploadedBy: { type: String, default: "Instructor" },
  },
  { timestamps: true }
);

const LibraryItem = mongoose.models.LibraryItem || mongoose.model<ILibraryItem>("LibraryItem", libraryItemSchema);
export default LibraryItem;

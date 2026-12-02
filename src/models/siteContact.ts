import mongoose, { Schema, Document } from "mongoose";

export interface ISiteContact extends Document {
  key: string;
  email: string;
  phone: string;
  address: string;
  officeHours: string;
  facebookUrl?: string;
  telegramUrl?: string;
  youtubeUrl?: string;
  note?: string;
  updatedAt: Date;
}

const SiteContactSchema: Schema = new Schema(
  {
    key: { type: String, default: "primary", unique: true },
    email: { type: String, default: "support@funandlearn.com", trim: true },
    phone: { type: String, default: "+95 9 123 456 789", trim: true },
    address: { type: String, default: "Yangon, Myanmar", trim: true },
    officeHours: {
      type: String,
      default: "Mon – Sat · 9:00 AM – 6:00 PM",
      trim: true,
    },
    facebookUrl: { type: String, default: "", trim: true },
    telegramUrl: { type: String, default: "", trim: true },
    youtubeUrl: { type: String, default: "", trim: true },
    note: {
      type: String,
      default:
        "Reach out to our academic team for program guidance, enrollment support, or partnership inquiries.",
      trim: true,
    },
  },
  { timestamps: true }
);

export default mongoose.models.SiteContact ||
  mongoose.model<ISiteContact>("SiteContact", SiteContactSchema);

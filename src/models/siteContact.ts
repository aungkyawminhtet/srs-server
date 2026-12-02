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
  tiktokUrl?: string;
  note?: string;
  updatedAt: Date;
}

const SiteContactSchema: Schema = new Schema(
  {
    key: { type: String, default: "primary", unique: true },
    email: { type: String, default: "support@technoversemyanmar.com", trim: true },
    phone: { type: String, default: "09953324555", trim: true },
    address: { type: String, default: "Yangon, Myanmar", trim: true },
    officeHours: {
      type: String,
      default: "Mon – Sat · 9:00 AM – 6:00 PM",
      trim: true,
    },
    facebookUrl: {
      type: String,
      default: "https://www.facebook.com/Technoverse.myanmar?mibextid=ZbWKwL",
      trim: true,
    },
    telegramUrl: {
      type: String,
      default: "https://t.me/+hwJ3Vwwk9mJhYjhl",
      trim: true,
    },
    youtubeUrl: {
      type: String,
      default: "https://www.youtube.com/@technoversemyanmar7623",
      trim: true,
    },
    tiktokUrl: {
      type: String,
      default: "https://www.tiktok.com/@technoverse.myanm?_t=ZS-8y4QhpJtnIG&_r=1",
      trim: true,
    },
    note: {
      type: String,
      default:
        "သင်တန်း တက်ရောက်ဖို့ဆိုရင် Registration အမြန်လုပ်ပေးထားပါခင်ဗျာ။ Reach out to Technoverse Myanmar for coding, AI, and robotics program guidance.",
      trim: true,
    },
  },
  { timestamps: true }
);

export default mongoose.models.SiteContact ||
  mongoose.model<ISiteContact>("SiteContact", SiteContactSchema);

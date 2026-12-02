import mongoose, { Schema, Document } from "mongoose";

export interface IConsultation extends Document {
  requestCode: string;
  fullName: string;
  email: string;
  phone: string;
  grade: string;
  programId?: mongoose.Types.ObjectId;
  programTitle: string;
  preferredDate: string;
  preferredTime: string;
  timezone?: string;
  notes?: string;
  status: "pending" | "complete";
  isRead: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const consultationSchema = new Schema<IConsultation>(
  {
    requestCode: { type: String, unique: true },
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    phone: { type: String, required: true, trim: true },
    grade: { type: String, required: true, trim: true },
    programId: { type: Schema.Types.ObjectId, ref: "Program" },
    programTitle: { type: String, required: true, trim: true },
    preferredDate: { type: String, required: true, trim: true },
    preferredTime: { type: String, required: true, trim: true },
    timezone: { type: String, default: "Local Time" },
    notes: { type: String, default: "" },
    status: {
      type: String,
      enum: ["pending", "complete"],
      default: "pending",
    },
    isRead: { type: Boolean, default: false },
  },
  { timestamps: true }
);

consultationSchema.pre("save", async function (next) {
  if (this.isNew && !this.requestCode) {
    const ConsultationModel =
      mongoose.models.Consultation || mongoose.model("Consultation");
    const count = await ConsultationModel.countDocuments();
    const randomSuffix = Math.floor(10 + Math.random() * 89);
    this.requestCode = `CON-${1001 + count}${randomSuffix}`;
  }
  next();
});

const Consultation =
  mongoose.models.Consultation ||
  mongoose.model<IConsultation>("Consultation", consultationSchema);

export default Consultation;

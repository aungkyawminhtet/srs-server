import mongoose, { Schema, Document } from "mongoose";

export interface IRole extends Document {
  name: string;
  permits: mongoose.Types.ObjectId[];
}

const roleSchema = new Schema<IRole>({
  name: { type: String, required: true },
  permits: [{ type: Schema.Types.ObjectId, ref: "permit" }],
});

const Role = mongoose.model<IRole>("role", roleSchema);
module.exports = Role;
export default Role;


import mongoose, { Schema, Document } from "mongoose";

export interface IPermit extends Document {
  name: string;
}

const permitSchema = new Schema<IPermit>({
  name: { type: String, required: true, unique: true },
});

const Permit = mongoose.model<IPermit>("permit", permitSchema);
module.exports = Permit;
export default Permit;


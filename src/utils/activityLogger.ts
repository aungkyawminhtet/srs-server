import mongoose from "mongoose";
import ActivityLog, {
  ActivityCategory,
  ActivityResult,
} from "../models/activityLog";

interface LogActivityInput {
  req?: any;
  event: string;
  record: string;
  category: ActivityCategory;
  result: ActivityResult;
  details?: string;
  actorName?: string;
  actorRole?: string;
}

export async function logActivity(input: LogActivityInput): Promise<void> {
  try {
    const reqUser = input.req?.user;
    const rawId = reqUser?._id || reqUser?.id;
    const actorId =
      rawId && mongoose.Types.ObjectId.isValid(String(rawId))
        ? new mongoose.Types.ObjectId(String(rawId))
        : undefined;

    const actorName =
      input.actorName ||
      reqUser?.name ||
      reqUser?.email ||
      "System";
    const actorRole = input.actorRole || reqUser?.role || "system";

    await new ActivityLog({
      event: input.event,
      record: input.record,
      actorId,
      actorName,
      actorRole,
      category: input.category,
      result: input.result,
      details: input.details || "",
    }).save();
  } catch (err) {
    console.error("[activityLogger] Failed to write activity log:", err);
  }
}

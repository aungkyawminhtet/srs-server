import mongoose from "mongoose";

const DbConnect = async (): Promise<void> => {
  try {
    const mongoUri = process.env.MONGO_DB;
    if (!mongoUri) {
      throw new Error("MONGO_DB environment variable is not defined");
    }
    await mongoose.connect(mongoUri);
    console.log("Database connected successfully");
  } catch (error) {
    console.error("Database connection error: ", error);
  }
};

module.exports = { DbConnect };
export { DbConnect };


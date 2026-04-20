import mongoose from "mongoose";

export const connectMongo = async (mongodbUri) => {
  mongoose.set("strictQuery", true);
  try {
    await mongoose.connect(mongodbUri);
    console.log("MongoDB connected");
    return true;
  } catch (error) {
    console.warn("MongoDB connection failed, continuing without DB:", error.message);
    return false;
  }
};

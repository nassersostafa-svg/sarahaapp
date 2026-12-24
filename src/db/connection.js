import mongoose from "mongoose";
import config from "../config/index.js";

const connectDB = async (uri = config.dbUrl) => {
  if (!uri) {
    throw new Error(
      "No database configured. Set DB_URL (or MONGO_URI) in config/local.env, or leave it empty to use the bundled local MongoDB for development."
    );
  }
  mongoose.set("strictQuery", true);
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
  console.log(`Connected to MongoDB (${mongoose.connection.name})`);
  return mongoose.connection;
};

export const isDbReady = () => mongoose.connection.readyState === 1;

export default connectDB;

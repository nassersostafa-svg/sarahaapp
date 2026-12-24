import mongoose from "mongoose";
import fs from "fs";
import path from "path";

const DEV_URI = "mongodb://127.0.0.1:27017/sarahaapp_dev";
const DEV_DBPATH = path.resolve(".data/mongo");

async function reachable(uri) {
  const connection = mongoose.createConnection(uri, { serverSelectionTimeoutMS: 800 });
  try {
    await connection.asPromise();
    await connection.db.admin().ping();
    return true;
  } catch {
    return false;
  } finally {
    await connection.close().catch(() => {});
  }
}

/**
 * Used only when DB_URL is not set, so `npm run seed` and `npm run start:dev`
 * work on a fresh clone with no MongoDB installed. Data lives in .data/mongo.
 */
export async function ensureDevMongo() {
  if (await reachable(DEV_URI)) return DEV_URI;

  let MongoMemoryServer;
  try {
    ({ MongoMemoryServer } = await import("mongodb-memory-server"));
  } catch {
    throw new Error(
      "No DB_URL set and mongodb-memory-server is not installed. Run `npm install`, or point DB_URL at a real MongoDB."
    );
  }

  fs.mkdirSync(DEV_DBPATH, { recursive: true });
  const server = await MongoMemoryServer.create({
    instance: {
      port: 27017,
      dbName: "saraha_dev",
      dbPath: DEV_DBPATH,
      storageEngine: "wiredTiger",
    },
  });
  console.log(`No DB_URL set: using a local MongoDB on ${server.getUri()} (data in .data/mongo)`);
  return DEV_URI;
}

export default ensureDevMongo;

import express from "express";
import bootstrap from "./app.controller.js";
import User from "./model/user.model.js";
import schedule from "node-schedule";
import fs from "fs";
import path from "path";
import config from "./config/index.js";
import connectDB from "./db/connection.js";
import { ensureDevMongo } from "./db/dev-mongo.js";
import { deletefolder } from "./utils/cloud/index.js";

const RETENTION_DAYS = 90;

// Nightly: remove accounts that were deleted more than 90 days ago, together
// with the files they uploaded.
schedule.scheduleJob("1 2 3 * * *", async () => {
  try {
    const cutoff = new Date(Date.now() - RETENTION_DAYS * 24 * 60 * 60 * 1000);
    const users = await User.find({ deletedAt: { $lte: cutoff } });

    for (const user of users) {
      if (config.cloudinary.configured) {
        await deletefolder(`sarah_app/users/${user._id}`);
      }
      await fs.promises
        .rm(path.join(config.uploadDir, "users", String(user._id)), { recursive: true, force: true })
        .catch(() => {});
    }

    if (users.length) {
      await User.deleteMany({ deletedAt: { $lte: cutoff } });
      console.log(`[cleanup] removed ${users.length} deleted account(s)`);
    }
  } catch (error) {
    console.error("[cleanup] failed:", error.message);
  }
});

const start = async () => {
  const uri = config.dbUrl || (await ensureDevMongo());
  await connectDB(uri);

  const app = express();
  await bootstrap(app, express);

  app.listen(config.port, () => {
    console.log(`Server is running on port ${config.port}`);
  });
};

start().catch((error) => {
  console.error(`Failed to start: ${error.message}`);
  process.exit(1);
});

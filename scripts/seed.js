import mongoose from "mongoose";
import fs from "fs";
import path from "path";
import config from "../src/config/index.js";
import { ensureDevMongo } from "../src/db/dev-mongo.js";
import User from "../src/model/user.model.js";
import Message from "../src/model/message.model.js";
import { hashPassword } from "../src/utils/hash/index.js";

const ASSETS = ["postcard-dunes.png", "postcard-evening.png", "postcard-sea.png"];

const inboxForMona = [
  { content: "You are the only person in this class who explains things without making me feel stupid. Thank you.", daysAgo: 1 },
  { content: "I still think about the way you handled that meeting. Everyone else froze.", daysAgo: 2 },
  { content: "That playlist you left on in the studio carried my whole week.", daysAgo: 3 },
  { content: "I never said it, but I read every word you post. This one hit.", daysAgo: 4, image: 0 },
  { content: "Your handwriting on the whiteboard is unreasonably beautiful.", daysAgo: 5 },
  { content: "Someone told me you were the one who fixed the printer at 11pm and never mentioned it.", daysAgo: 6 },
  { content: "You deserve a better friend group than the one you keep showing up for.", daysAgo: 8 },
  { content: "The postcard you sent from Aswan is on my wall.", daysAgo: 9, image: 2 },
  { content: "I hope this does not sound strange. I just wanted you to know the room is calmer when you are in it.", daysAgo: 11 },
  { content: "You were right about the pitch deck. I rewrote it and got the meeting.", daysAgo: 12 },
  { content: "Please keep writing. The last one made me call my mother.", daysAgo: 15 },
  { content: "The coffee order you memorised for me is the nicest thing anyone has done this month.", daysAgo: 18 },
  { content: "I saw you help that kid at the station and I have been thinking about it since.", daysAgo: 21, image: 1 },
  { content: "You are allowed to rest, you know. Not everything has to be finished tonight.", daysAgo: 24 },
];

const inboxForOmar = [
  { content: "The way you talk about your grandmother makes me miss mine.", daysAgo: 2 },
  { content: "Your lecture notes saved my semester. I owe you.", daysAgo: 4 },
  { content: "I have been trying to write this for a week. You make people feel seen.", daysAgo: 6, image: 1 },
  { content: "That photograph you took in the rain is still my lock screen.", daysAgo: 7 },
  { content: "You laughed at my joke when nobody else did. Small thing. Not small to me.", daysAgo: 10 },
  { content: "You should send the article out. It is better than you think it is.", daysAgo: 14 },
  { content: "Somebody in this building likes you very much and will never say it out loud.", daysAgo: 19 },
];

const daysAgo = (n) => new Date(Date.now() - n * 24 * 60 * 60 * 1000 - Math.random() * 8 * 60 * 60 * 1000);

async function upsertUser({ firstName, lastName, email, password }) {
  const hashed = await hashPassword(password);
  const existing = await User.findOne({ email });
  const values = {
    firstName,
    lastName,
    email,
    password: hashed,
    isVerified: true,
    userAgent: "local",
    dob: new Date("2001-04-12"),
  };
  if (existing) {
    Object.assign(existing, values);
    existing.deletedAt = undefined;
    existing.otp = undefined;
    existing.otpExpiry = undefined;
    await existing.save();
    return existing;
  }
  return User.create(values);
}

async function copyAssets() {
  const folder = path.join(config.uploadDir, "seed");
  fs.mkdirSync(folder, { recursive: true });
  for (const name of ASSETS) {
    const from = path.resolve("seed/assets", name);
    const to = path.join(folder, name);
    if (fs.existsSync(from)) fs.copyFileSync(from, to);
  }
  return (index) => ({
    secure_url: `/uploads/seed/${ASSETS[index]}`,
    public_id: `seed/${ASSETS[index]}`,
    storage: "local",
  });
}

async function seedInbox(user, entries, attachmentFor) {
  await Message.deleteMany({ receiver: user._id });
  const docs = entries.map((entry) => ({
    receiver: user._id,
    content: entry.content,
    attachment: typeof entry.image === "number" ? [attachmentFor(entry.image)] : [],
    createdAt: daysAgo(entry.daysAgo),
    updatedAt: daysAgo(entry.daysAgo),
  }));
  await Message.insertMany(docs);
  return docs.length;
}

const run = async () => {
  const uri = config.dbUrl || (await ensureDevMongo());
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
  console.log(`Seeding ${mongoose.connection.name}…`);

  const mona = await upsertUser({
    firstName: "mona",
    lastName: "hassan",
    email: config.seed.email,
    password: config.seed.password,
  });
  const omar = await upsertUser({
    firstName: "omar",
    lastName: "fahmy",
    email: config.seed.otherEmail,
    password: config.seed.password,
  });

  const attachmentFor = await copyAssets();

  const monaCount = await seedInbox(mona, inboxForMona, attachmentFor);
  const omarCount = await seedInbox(omar, inboxForOmar, attachmentFor);

  console.log(`  ${config.seed.email} — ${monaCount} messages (profile: /u/${mona._id})`);
  console.log(`  ${config.seed.otherEmail} — ${omarCount} messages (profile: /u/${omar._id})`);
  console.log(`\nSign in with ${config.seed.email} / ${config.seed.password}`);

  await mongoose.disconnect();
};

run().catch(async (error) => {
  console.error(`Seed failed: ${error.message}`);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});

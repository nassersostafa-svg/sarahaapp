import fs from "fs";
import path from "path";
import { nanoid } from "nanoid";
import config from "../../config/index.js";
import cloudinary from "../cloud/index.js";

// Uploaded files are served from the API at /uploads/<folder>/<file>.
export const PUBLIC_PREFIX = "/uploads";

const useCloudinary = () =>
  config.cloudinary.configured && process.env.STORAGE_DRIVER !== "local";

const safeExtension = (originalName = "") =>
  path
    .extname(originalName)
    .toLowerCase()
    .replace(/[^.a-z0-9]/g, "")
    .slice(0, 6);

export async function saveFile(file, folder) {
  if (!file) return null;
  const name = `${nanoid(12)}${safeExtension(file.originalname)}`;

  if (useCloudinary()) {
    const { secure_url, public_id } = await cloudinary.uploader.upload(file.path, {
      folder: `sarah_app/${folder}`,
    });
    await fs.promises.unlink(file.path).catch(() => {});
    return { secure_url, public_id, storage: "cloudinary" };
  }

  const dir = path.join(config.uploadDir, folder);
  fs.mkdirSync(dir, { recursive: true });
  const target = path.join(dir, name);
  try {
    await fs.promises.rename(file.path, target);
  } catch {
    await fs.promises.copyFile(file.path, target);
    await fs.promises.unlink(file.path).catch(() => {});
  }

  const relative = path.posix.join(folder, name);
  return { secure_url: `${PUBLIC_PREFIX}/${relative}`, public_id: relative, storage: "local" };
}

export async function saveFiles(files = [], folder) {
  const saved = [];
  for (const file of files) {
    saved.push(await saveFile(file, folder));
  }
  return saved;
}

export async function removeFile(doc) {
  if (!doc) return;
  if (doc.storage === "cloudinary" && doc.public_id) {
    await cloudinary.uploader.destroy(doc.public_id).catch(() => {});
    return;
  }
  if (!doc.public_id) return;
  const target = path.join(config.uploadDir, doc.public_id);
  await fs.promises.unlink(target).catch(() => {});
}

export async function removeFiles(docs = []) {
  for (const doc of docs) await removeFile(doc);
}

/** Best-effort cleanup of multer temp files left behind by a failed request. */
export async function discardTemp(file) {
  if (file?.path) await fs.promises.unlink(file.path).catch(() => {});
}

import { fileTypeFromBuffer } from "file-type";
import fs from "fs";
import { discardTemp } from "../utils/storage/index.js";

const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

const check = async (file) => {
  let buffer;
  if (file.path) {
    buffer = fs.readFileSync(file.path);
  } else if (file.buffer) {
    buffer = file.buffer;
  } else {
    return false;
  }
  const type = await fileTypeFromBuffer(buffer);
  return Boolean(type && allowedTypes.includes(type.mime));
};

export const fileValidationMiddleware = async (req, res, next) => {
  try {
    const files = Array.isArray(req.files) ? req.files : req.file ? [req.file] : [];

    for (const file of files) {
      if (!(await check(file))) {
        for (const item of files) await discardTemp(item);
        return res.status(400).json({ message: "Only JPEG, PNG or WebP images are allowed", success: false });
      }
    }
    next();
  } catch (error) {
    console.error("File validation error:", error.message);
    return res.status(500).json({ message: "Could not read the uploaded file", success: false });
  }
};

export default fileValidationMiddleware;

import multer from "multer";
import { nanoid } from "nanoid";
import fs from "fs";
import path from "path";
import config from "../../config/index.js";

// Files land in uploads/tmp first; src/utils/storage moves them to their final
// folder (or to Cloudinary) once the request has passed validation.
export const TMP_DIR = path.join(config.uploadDir, "tmp");

export function fileupload({ maxBytes = config.uploadMaxBytes, maxFiles = 10 } = {}) {
  fs.mkdirSync(TMP_DIR, { recursive: true });

  const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, TMP_DIR),
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname || "").toLowerCase().replace(/[^.a-z0-9]/g, "");
      cb(null, `${nanoid(12)}${ext.slice(0, 6)}`);
    },
  });

  return multer({ storage, limits: { fileSize: maxBytes, files: maxFiles } });
}

export default fileupload;

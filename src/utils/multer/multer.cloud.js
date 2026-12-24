import { fileupload } from "./multer.local.js";

// Kept so existing routes keep working: uploads are staged on local disk and
// src/utils/storage sends them to Cloudinary only when it is configured.
export function fileuploadcloud(options) {
  return fileupload(options);
}

export default fileuploadcloud;

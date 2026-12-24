import { v2 as cloudinary } from "cloudinary";
import config from "../../config/index.js";

cloudinary.config({
  api_key: config.cloudinary.apiKey,
  api_secret: config.cloudinary.apiSecret,
  cloud_name: config.cloudinary.cloudName,
});

export async function uploadfile({ path, options }) {
  return await cloudinary.uploader.upload(path, options);
}

export async function deletefolder(path) {
  await cloudinary.api.delete_resources_by_prefix(path);
  await cloudinary.api.delete_folder(path);
}

export default cloudinary;

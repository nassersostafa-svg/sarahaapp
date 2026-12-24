import dotenv from "dotenv";
import fs from "fs";
import path from "path";

// config/local.env is gitignored; .env in the project root works too.
for (const file of ["config/local.env", "config/.env", ".env"]) {
  if (fs.existsSync(file)) dotenv.config({ path: file, quiet: true });
}

const port = Number(process.env.PORT || 5000);
const uploadDir = path.resolve(process.env.UPLOAD_DIR || "uploads");

const cloudinaryConfigured = Boolean(
  process.env.CLOUD_NAME && process.env.API_KEY && process.env.API_SECRET
);

export const config = {
  env: process.env.NODE_ENV || "development",
  isProduction: process.env.NODE_ENV === "production",
  port,
  dbUrl: process.env.DB_URL || process.env.MONGO_URI || "",
  jwtSecret: process.env.JWT_SECRET || "dev-only-access-secret-change-me",
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || "dev-only-refresh-secret-change-me",
  accessTokenTtl: process.env.JWT_EXPIRES_IN || "1d",
  refreshTokenTtl: process.env.JWT_REFRESH_EXPIRES_IN || "7d",
  clientUrl: (process.env.CLIENT_URL || "http://localhost:5173").replace(/\/+$/, ""),
  publicUrl: (process.env.PUBLIC_URL || `http://localhost:${port}`).replace(/\/+$/, ""),
  uploadDir,
  uploadMaxBytes: Number(process.env.UPLOAD_MAX_BYTES || 5 * 1024 * 1024),
  cloudinary: {
    configured: cloudinaryConfigured,
    cloudName: process.env.CLOUD_NAME,
    apiKey: process.env.API_KEY,
    apiSecret: process.env.API_SECRET,
  },
  mail: {
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port: Number(process.env.SMTP_PORT || 587),
    user: process.env.EMAIL || "",
    pass: process.env.PASSWORD || "",
    from: process.env.EMAIL_FROM || process.env.EMAIL || "",
    get configured() {
      return Boolean(this.user && this.pass);
    },
  },
  googleClientId: process.env.GOOGLE_CLIENT_ID || "",
  seed: {
    email: process.env.SEED_EMAIL || "mona@example.com",
    password: process.env.SEED_PASSWORD || "Passw0rd!",
    otherEmail: process.env.SEED_OTHER_EMAIL || "omar@example.com",
  },
};

export const jwtSecretsAreDevDefaults =
  !process.env.JWT_SECRET || !process.env.JWT_REFRESH_SECRET;

export default config;
